import type * as tfType from '@tensorflow/tfjs';
import type { PredictionItem } from '../types/waste';

export interface TfLayersClassifier {
  model: tfType.LayersModel;
  labels: string[];
  imageSize: number;
  modelName?: string;
}

export type LoadedModel =
  | { kind: 'tm'; model: TfLayersClassifier; labels: string[]; modelName?: string }
  | { kind: 'demo'; labels: string[]; reason?: string };

interface TmMetadataJson {
  labels?: unknown;
  imageSize?: unknown;
  modelName?: unknown;
}

const DEFAULT_IMAGE_SIZE = 224;

let cachedCanvas: HTMLCanvasElement | null = null;

function getSharedCanvas(): HTMLCanvasElement {
  if (!cachedCanvas) {
    cachedCanvas = document.createElement('canvas');
  }
  return cachedCanvas;
}

export async function ensureTfBackend(): Promise<typeof tfType> {
  const tfMod = (await import('@tensorflow/tfjs')) as unknown as typeof tfType & {
    default?: typeof tfType;
  };
  const tf = tfMod.default ?? tfMod;
  try {
    if (typeof tf.ready === 'function') {
      await tf.ready();
    }
  } catch {
    if (typeof tf.setBackend === 'function') {
      await tf.setBackend('cpu');
      if (typeof tf.ready === 'function') {
        await tf.ready();
      }
    }
  }
  return tf;
}

const BUILTIN_LABELS = [
  'Nhựa tái chế',
  'Giấy & Carton',
  'Thủy tinh',
  'Kim loại / Vỏ lon',
  'Rác hữu cơ',
  'Pin',
  'Nền / Vật lạ',
];

const SAMPLE_SRC_LABELS: Array<{ token: string; label: string; score: number }> = [
  { token: 'pet-bottle', label: 'Nhựa tái chế', score: 94 },
  { token: 'cardboard-box', label: 'Giấy & Carton', score: 91 },
  { token: 'glass-jar', label: 'Thủy tinh', score: 92 },
  { token: 'aluminum-can', label: 'Kim loại / Vỏ lon', score: 89 },
  { token: 'organic-fruit', label: 'Rác hữu cơ', score: 90 },
  { token: 'used-battery', label: 'Pin', score: 88 },
  { token: 'background-object', label: 'Nền / Vật lạ', score: 90 },
  { token: 'mixed-waste', label: 'Nền / Vật lạ', score: 90 },
];

export function normalizeModelUrl(rawInput: string): {
  modelUrl: string;
  metadataUrl: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Vui lòng nhập đường dẫn model từ Teachable Machine.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Đường dẫn không hợp lệ. Ví dụ: https://teachablemachine.withgoogle.com/models/xxxx/');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Đường dẫn model phải bắt đầu bằng http:// hoặc https://.');
  }

  const cleanPath = parsed.pathname.replace(/\/(model|metadata)\.json$/i, '').replace(/\/+$/, '');
  const base = `${parsed.origin}${cleanPath}/`;

  return {
    modelUrl: `${base}model.json`,
    metadataUrl: `${base}metadata.json`,
  };
}

export function validateModelFiles(files: File[]): {
  modelFile: File;
  weightsFile: File;
  metadataFile: File;
} {
  const byName = new Map<string, File>();
  for (const file of files) {
    byName.set(file.name.toLowerCase(), file);
  }

  const modelFile = byName.get('model.json');
  const weightsFile = byName.get('weights.bin');
  const metadataFile = byName.get('metadata.json');

  const missing: string[] = [];
  if (!modelFile) missing.push('model.json');
  if (!metadataFile) missing.push('metadata.json');
  if (!weightsFile) missing.push('weights.bin');

  if (missing.length > 0) {
    throw new Error(`Thiếu tệp model bắt buộc: ${missing.join(', ')}.`);
  }

  return {
    modelFile: modelFile!,
    weightsFile: weightsFile!,
    metadataFile: metadataFile!,
  };
}

function parseMetadata(raw: TmMetadataJson): {
  labels: string[];
  imageSize: number;
  modelName?: string;
} {
  if (!Array.isArray(raw?.labels) || raw.labels.length === 0) {
    throw new Error('metadata.json không chứa danh sách nhãn hợp lệ.');
  }
  const labels = raw.labels.map((item) => String(item));
  const imageSize =
    typeof raw.imageSize === 'number' && Number.isFinite(raw.imageSize) && raw.imageSize > 0
      ? raw.imageSize
      : DEFAULT_IMAGE_SIZE;
  const modelName =
    typeof raw.modelName === 'string' && raw.modelName.trim() ? raw.modelName.trim() : undefined;
  return { labels, imageSize, ...(modelName ? { modelName } : {}) };
}

async function warmupClassifier(
  tf: typeof tfType,
  model: tfType.LayersModel,
  imageSize: number
): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  try {
    const output = tf.tidy(() => {
      const dummy = tf.zeros([1, imageSize, imageSize, 3], 'float32');
      return model.predict(dummy) as tfType.Tensor;
    });
    await output.data();
    output.dispose();
  } catch {
    // Non-fatal: first real prediction compiles shaders if warm-up fails
  }
}

async function loadTfClassifierFromUrl(
  modelUrl: string,
  metadataUrl: string
): Promise<TfLayersClassifier> {
  const res = await fetch(metadataUrl, { cache: 'no-cache' });
  const contentType = res.headers.get('content-type')?.toLowerCase() ?? '';
  if (!res.ok) {
    throw new Error(`Không tìm thấy metadata.json (HTTP ${res.status}).`);
  }
  if (contentType.includes('html')) {
    throw new Error('Đường dẫn metadata.json trả về HTML thay vì JSON.');
  }
  const metadata = parseMetadata((await res.json()) as TmMetadataJson);
  const tf = await ensureTfBackend();
  const model = await tf.loadLayersModel(modelUrl);
  await warmupClassifier(tf, model, metadata.imageSize);
  return {
    model,
    labels: metadata.labels,
    imageSize: metadata.imageSize,
    ...(metadata.modelName ? { modelName: metadata.modelName } : {}),
  };
}

async function loadTfClassifierFromFiles(
  modelFile: File,
  weightsFile: File,
  metadataFile: File
): Promise<TfLayersClassifier> {
  const metadataText = await new Response(metadataFile).text();
  const metadata = parseMetadata(JSON.parse(metadataText) as TmMetadataJson);
  const tf = await ensureTfBackend();
  const model = await tf.loadLayersModel(tf.io.browserFiles([modelFile, weightsFile]));
  await warmupClassifier(tf, model, metadata.imageSize);
  return {
    model,
    labels: metadata.labels,
    imageSize: metadata.imageSize,
    ...(metadata.modelName ? { modelName: metadata.modelName } : {}),
  };
}

export async function loadModelFromUrl(rawInput: string): Promise<LoadedModel> {
  const { modelUrl, metadataUrl } = normalizeModelUrl(rawInput);
  try {
    const classifier = await loadTfClassifierFromUrl(modelUrl, metadataUrl);
    return {
      kind: 'tm',
      model: classifier,
      labels: classifier.labels,
      ...(classifier.modelName ? { modelName: classifier.modelName } : {}),
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Không thể tải model từ liên kết này. Hãy kiểm tra lại link Teachable Machine hoặc quyền truy cập CORS (${detail}).`
    );
  }
}

export async function loadModelFromFiles(files: File[]): Promise<LoadedModel> {
  const { modelFile, weightsFile, metadataFile } = validateModelFiles(files);
  try {
    const classifier = await loadTfClassifierFromFiles(modelFile, weightsFile, metadataFile);
    return {
      kind: 'tm',
      model: classifier,
      labels: classifier.labels,
      ...(classifier.modelName ? { modelName: classifier.modelName } : {}),
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Không thể đọc 3 tệp model TensorFlow.js (${detail}).`);
  }
}

export function createDemoModel(reason?: string): LoadedModel {
  return {
    kind: 'demo',
    labels: [...BUILTIN_LABELS],
    ...(reason ? { reason } : {}),
  };
}

export async function loadBuiltinModel(): Promise<LoadedModel> {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const envUrl = metaEnv?.VITE_TM_MODEL_URL?.trim();

  if (envUrl) {
    try {
      return await loadModelFromUrl(envUrl);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      console.error('[TachRac] Failed to load model from VITE_TM_MODEL_URL:', err);
      return createDemoModel(detail);
    }
  }

  try {
    const classifier = await loadTfClassifierFromUrl('model/model.json', 'model/metadata.json');
    return {
      kind: 'tm',
      model: classifier,
      labels: classifier.labels,
      ...(classifier.modelName ? { modelName: classifier.modelName } : {}),
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[TachRac] Failed to load built-in model:', err);
    return createDemoModel(detail);
  }
}

function getElementDimensions(
  element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): { width: number; height: number } {
  if ('videoWidth' in element && element.videoWidth) {
    return { width: element.videoWidth, height: element.videoHeight };
  }
  if ('naturalWidth' in element && element.naturalWidth) {
    return { width: element.naturalWidth, height: element.naturalHeight };
  }
  return { width: element.width || 320, height: element.height || 240 };
}

function cropElementToCanvas(
  element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  size: number,
  options?: { flipped?: boolean; cropRect?: [number, number, number, number] }
): HTMLCanvasElement {
  const canvas = getSharedCanvas();
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo 2D canvas để xử lý ảnh.');
  }

  const { width, height } = getElementDimensions(element);
  let sx = 0;
  let sy = 0;
  let sw = width;
  let sh = height;

  if (options?.cropRect) {
    const [rx, ry, rw, rh] = options.cropRect;
    sx = Math.max(0, Math.min(width - 1, rx));
    sy = Math.max(0, Math.min(height - 1, ry));
    sw = Math.max(1, Math.min(width - sx, rw));
    sh = Math.max(1, Math.min(height - sy, rh));
  } else {
    const minSide = Math.min(width, height);
    sx = Math.max(0, (width - minSide) / 2);
    sy = Math.max(0, (height - minSide) / 2);
    sw = minSide;
    sh = minSide;
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  if (options?.flipped) {
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(element, sx, sy, sw, sh, 0, 0, size, size);
  ctx.restore();

  return canvas;
}

function computeDemoSeed(
  element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): number {
  const { width: w, height: h } = getElementDimensions(element);
  const src =
    'currentSrc' in element && element.currentSrc
      ? element.currentSrc
      : 'src' in element && element.src
        ? element.src
        : '';
  let hash = w * 31 + h * 17;
  for (let i = 0; i < src.length; i += 1) {
    hash = (hash * 33 + src.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export async function predictFromElement(
  loaded: LoadedModel,
  element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  options?: { flipped?: boolean; cropRect?: [number, number, number, number] }
): Promise<PredictionItem[]> {
  if (loaded.kind === 'demo') {
    const src = (
      'currentSrc' in element && element.currentSrc
        ? element.currentSrc
        : 'src' in element && element.src
          ? element.src
          : ''
    ).toLowerCase();
    const matchedSample = SAMPLE_SRC_LABELS.find((entry) => src.includes(entry.token));
    const seed = computeDemoSeed(element);
    const matchedIndex = matchedSample
      ? loaded.labels.findIndex((label) => label === matchedSample.label)
      : -1;
    const winnerIndex = matchedIndex >= 0 ? matchedIndex : seed % loaded.labels.length;
    const rawWeights = loaded.labels.map((_, idx) => {
      if (idx === winnerIndex) {
        return matchedSample ? matchedSample.score * 4 : 76 + ((seed >> 3) % 18);
      }
      if (matchedSample) {
        return 1 + (((seed >> (idx + 1)) + idx * 3) % 4);
      }
      return 2 + (((seed >> (idx + 1)) + idx * 5) % 9);
    });
    const sum = rawWeights.reduce((acc, v) => acc + v, 0);
    return loaded.labels
      .map((className, idx) => ({
        className,
        probability: Number((rawWeights[idx] / sum).toFixed(4)),
      }))
      .sort((a, b) => b.probability - a.probability);
  }

  const tf = await ensureTfBackend();
  const canvas = cropElementToCanvas(element, loaded.model.imageSize, options);
  const logits = tf.tidy(() => {
    const pixels = tf.browser.fromPixels(canvas);
    const batched = pixels.expandDims(0).toFloat().div(127.5).sub(1);
    return loaded.model.model.predict(batched) as tfType.Tensor;
  });

  const values = await logits.data();
  logits.dispose();

  return loaded.labels
    .map((className, idx) => ({
      className,
      probability: Number((values[idx] ?? 0).toFixed(4)),
    }))
    .sort((a, b) => b.probability - a.probability);
}

export interface PredictionSmoother {
  update: (items: PredictionItem[]) => PredictionItem[];
  reset: () => void;
}

export function createPredictionSmoother(alpha = 0.35): PredictionSmoother {
  const clampedAlpha = Math.max(0.05, Math.min(1, alpha));
  const emaByClass = new Map<string, number>();
  let initialized = false;

  return {
    update(items: PredictionItem[]): PredictionItem[] {
      if (items.length === 0) return [];

      if (!initialized) {
        initialized = true;
        for (const item of items) {
          emaByClass.set(item.className, item.probability);
        }
        return [...items].sort((a, b) => b.probability - a.probability);
      }

      const nextScores = new Map<string, number>();
      let total = 0;

      for (const item of items) {
        const prev = emaByClass.get(item.className) ?? item.probability;
        const blended = clampedAlpha * item.probability + (1 - clampedAlpha) * prev;
        const safe = Math.max(0, blended);
        nextScores.set(item.className, safe);
        total += safe;
      }

      emaByClass.clear();
      const normalized = items.map((item) => {
        const raw = nextScores.get(item.className) ?? 0;
        const prob = total > 0 ? raw / total : item.probability;
        emaByClass.set(item.className, prob);
        return {
          className: item.className,
          probability: Number(prob.toFixed(4)),
        };
      });

      return normalized.sort((a, b) => b.probability - a.probability);
    },
    reset(): void {
      emaByClass.clear();
      initialized = false;
    },
  };
}

export function disposeModel(loaded: LoadedModel | null): void {
  if (!loaded || loaded.kind !== 'tm') return;
  try {
    loaded.model.model.dispose();
  } catch {
    // Ignore disposal errors when WebGL context is already released
  }
}
