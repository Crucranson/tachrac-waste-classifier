import type { CustomMobileNet } from '@teachablemachine/image';
import type { PredictionItem } from '../types/waste';

export type LoadedModel =
  | { kind: 'tm'; model: CustomMobileNet; labels: string[] }
  | { kind: 'demo'; labels: string[]; reason?: string };

interface TmImageModule {
  load: (modelUrl: string, metadataUrl: string) => Promise<CustomMobileNet>;
  loadFromFiles: (model: File, weights: File, metadata: File) => Promise<CustomMobileNet>;
}

export function resolveTmImageModule(mod: unknown): TmImageModule {
  const candidate = mod as Record<string, unknown> | null | undefined;
  if (candidate && typeof candidate.load === 'function') {
    return candidate as unknown as TmImageModule;
  }
  const nested = candidate?.default as Record<string, unknown> | null | undefined;
  if (nested && typeof nested.load === 'function') {
    return nested as unknown as TmImageModule;
  }
  throw new Error('Không tìm thấy hàm load() trong @teachablemachine/image.');
}

async function ensureTfBackend(): Promise<void> {
  const tfMod = (await import('@tensorflow/tfjs')) as unknown as {
    ready?: () => Promise<void>;
    setBackend?: (name: string) => Promise<boolean>;
    default?: {
      ready?: () => Promise<void>;
      setBackend?: (name: string) => Promise<boolean>;
    };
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

export async function loadModelFromUrl(rawInput: string): Promise<LoadedModel> {
  const { modelUrl, metadataUrl } = normalizeModelUrl(rawInput);
  try {
    await ensureTfBackend();
    const tmImage = resolveTmImageModule(await import('@teachablemachine/image'));
    const model = await tmImage.load(modelUrl, metadataUrl);
    return {
      kind: 'tm',
      model,
      labels: model.getClassLabels(),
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
    await ensureTfBackend();
    const tmImage = resolveTmImageModule(await import('@teachablemachine/image'));
    const model = await tmImage.loadFromFiles(modelFile, weightsFile, metadataFile);
    return {
      kind: 'tm',
      model,
      labels: model.getClassLabels(),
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
    const res = await fetch('model/metadata.json', { cache: 'no-cache' });
    const contentType = res.headers.get('content-type')?.toLowerCase() ?? '';
    if (!res.ok) {
      throw new Error(`Không tìm thấy model/metadata.json (HTTP ${res.status}).`);
    }
    if (contentType.includes('html')) {
      throw new Error('Đường dẫn model/metadata.json trả về HTML thay vì JSON.');
    }
    const metadata = (await res.json()) as { labels?: unknown };
    if (!Array.isArray(metadata?.labels) || metadata.labels.length === 0) {
      throw new Error('model/metadata.json không chứa danh sách nhãn hợp lệ.');
    }
    await ensureTfBackend();
    const tmImage = resolveTmImageModule(await import('@teachablemachine/image'));
    const model = await tmImage.load('model/model.json', 'model/metadata.json');
    return {
      kind: 'tm',
      model,
      labels: model.getClassLabels(),
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[TachRac] Failed to load built-in model:', err);
    return createDemoModel(detail);
  }
}

function computeDemoSeed(
  element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): number {
  const w = 'videoWidth' in element && element.videoWidth
    ? element.videoWidth
    : 'naturalWidth' in element && element.naturalWidth
      ? element.naturalWidth
      : element.width || 320;
  const h = 'videoHeight' in element && element.videoHeight
    ? element.videoHeight
    : 'naturalHeight' in element && element.naturalHeight
      ? element.naturalHeight
      : element.height || 240;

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
  options?: { flipped?: boolean }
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

  const predictions = await loaded.model.predict(element, options?.flipped ?? false);
  return [...predictions]
    .map((item) => ({
      className: item.className,
      probability: item.probability,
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
    const internal = loaded.model as unknown as {
      model?: { dispose?: () => void };
      truncatedModel?: { dispose?: () => void };
    };
    internal.model?.dispose?.();
    if (internal.truncatedModel) {
      loaded.model.dispose();
    }
  } catch {
    // Ignore disposal errors when WebGL context is already released
  }
}
