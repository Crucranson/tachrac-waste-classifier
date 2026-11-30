import type { CustomMobileNet } from '@teachablemachine/image';
import type { PredictionItem } from '../types/waste';

export type LoadedModel =
  | { kind: 'tm'; model: CustomMobileNet; labels: string[] }
  | { kind: 'demo'; labels: string[] };

const DEMO_LABELS = [
  'Nhựa tái chế',
  'Giấy & Carton',
  'Rác hữu cơ',
  'Kim loại / Vỏ lon',
  'Pin & Nguy hại',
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
    await import('@tensorflow/tfjs');
    const tmImage = await import('@teachablemachine/image');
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
    await import('@tensorflow/tfjs');
    const tmImage = await import('@teachablemachine/image');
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

export function createDemoModel(): LoadedModel {
  return {
    kind: 'demo',
    labels: [...DEMO_LABELS],
  };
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

  const src = 'currentSrc' in element ? element.currentSrc || element.src || '' : '';
  let hash = w * 31 + h * 17;
  for (let i = 0; i < src.length; i += 1) {
    hash = (hash * 33 + src.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export async function predictFromElement(
  loaded: LoadedModel,
  element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<PredictionItem[]> {
  if (loaded.kind === 'demo') {
    const seed = computeDemoSeed(element);
    const winnerIndex = seed % loaded.labels.length;
    const rawWeights = loaded.labels.map((_, idx) => {
      if (idx === winnerIndex) return 76 + ((seed >> 3) % 18);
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

  const predictions = await loaded.model.predict(element);
  return [...predictions]
    .map((item) => ({
      className: item.className,
      probability: item.probability,
    }))
    .sort((a, b) => b.probability - a.probability);
}

export function disposeModel(loaded: LoadedModel | null): void {
  if (!loaded || loaded.kind !== 'tm') return;
  try {
    loaded.model.dispose();
  } catch {
    // Ignore disposal errors when WebGL context is already released
  }
}
