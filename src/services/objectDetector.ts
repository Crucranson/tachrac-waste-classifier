import type { PredictionItem, WasteCategoryId } from '../types/waste';
import { resolveWasteGuide } from '../data/wasteGuides';
import { ensureTfBackend } from './tmModel';

export interface DetectedObject {
  bbox: [number, number, number, number];
  class: string;
  score: number;
}

export interface LoadedObjectDetector {
  detect: (
    element: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    maxNumBoxes?: number,
    minScore?: number
  ) => Promise<DetectedObject[]>;
  dispose: () => void;
}

export interface DisplayRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const COCO_LABELS_VI: Record<string, string> = {
  bottle: 'Chai',
  cup: 'Ly / Cốc',
  'wine glass': 'Ly thủy tinh',
  bowl: 'Bát / Hộp',
  banana: 'Chuối / Vỏ chuối',
  apple: 'Táo / Trái cây',
  orange: 'Cam / Trái cây',
  broccoli: 'Rau củ',
  carrot: 'Rau củ',
  sandwich: 'Thức ăn',
  'hot dog': 'Thức ăn',
  pizza: 'Thức ăn',
  donut: 'Thức ăn',
  cake: 'Thức ăn',
  book: 'Sách / Giấy',
  fork: 'Kim loại',
  knife: 'Kim loại',
  spoon: 'Kim loại',
  scissors: 'Kim loại',
  vase: 'Bình / Lọ',
  toothbrush: 'Nhựa',
};

const IGNORED_COCO_CLASSES = new Set<string>([
  'person',
  'chair',
  'couch',
  'bed',
  'dining table',
  'bench',
  'tv',
  'laptop',
  'mouse',
  'keyboard',
  'clock',
  'potted plant',
  'refrigerator',
  'oven',
  'sink',
  'microwave',
  'toaster',
  'toilet',
  'backpack',
  'handbag',
  'suitcase',
  'tie',
  'umbrella',
  'bicycle',
  'car',
  'motorcycle',
  'airplane',
  'bus',
  'train',
  'truck',
  'boat',
  'traffic light',
  'fire hydrant',
  'stop sign',
  'parking meter',
  'bird',
  'cat',
  'dog',
  'horse',
  'sheep',
  'cow',
  'elephant',
  'bear',
  'zebra',
  'giraffe',
  'frisbee',
  'skis',
  'snowboard',
  'sports ball',
  'kite',
  'baseball bat',
  'baseball glove',
  'skateboard',
  'surfboard',
  'tennis racket',
  'bed',
]);

const COCO_WASTE_PRIORS: Record<string, Partial<Record<WasteCategoryId, number>>> = {
  banana: { organic: 0.94, other: 0.06 },
  apple: { organic: 0.94, other: 0.06 },
  orange: { organic: 0.94, other: 0.06 },
  broccoli: { organic: 0.94, other: 0.06 },
  carrot: { organic: 0.94, other: 0.06 },
  sandwich: { organic: 0.94, other: 0.06 },
  'hot dog': { organic: 0.94, other: 0.06 },
  pizza: { organic: 0.94, other: 0.06 },
  donut: { organic: 0.94, other: 0.06 },
  cake: { organic: 0.94, other: 0.06 },
  bottle: { plastic: 0.6, glass: 0.32, metal: 0.08 },
  cup: { plastic: 0.54, paper: 0.28, glass: 0.18 },
  'wine glass': { glass: 0.9, plastic: 0.1 },
  vase: { glass: 0.8, plastic: 0.2 },
  bowl: { plastic: 0.48, glass: 0.3, paper: 0.22 },
  book: { paper: 0.94, other: 0.06 },
  fork: { metal: 0.88, plastic: 0.12 },
  knife: { metal: 0.88, plastic: 0.12 },
  spoon: { metal: 0.88, plastic: 0.12 },
  scissors: { metal: 0.88, plastic: 0.12 },
  toothbrush: { plastic: 0.9, other: 0.1 },
};

export function getCocoLabelVi(cocoClass: string): string {
  const normalized = cocoClass.toLowerCase().trim();
  if (COCO_LABELS_VI[normalized]) {
    return COCO_LABELS_VI[normalized];
  }
  if (!normalized) return 'Vật thể';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export async function loadObjectDetector(): Promise<LoadedObjectDetector> {
  await ensureTfBackend();
  const mod = (await import('@tensorflow-models/coco-ssd')) as unknown as {
    load?: (config?: { base?: 'mobilenet_v1' | 'mobilenet_v2' | 'lite_mobilenet_v2' }) => Promise<{
      detect: (
        img: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
        maxNumBoxes?: number,
        minScore?: number
      ) => Promise<DetectedObject[]>;
      dispose: () => void;
    }>;
    default?: {
      load?: (config?: { base?: 'mobilenet_v1' | 'mobilenet_v2' | 'lite_mobilenet_v2' }) => Promise<{
        detect: (
          img: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
          maxNumBoxes?: number,
          minScore?: number
        ) => Promise<DetectedObject[]>;
        dispose: () => void;
      }>;
    };
  };
  const cocoSsd = typeof mod.load === 'function' ? mod : mod.default;
  if (!cocoSsd || typeof cocoSsd.load !== 'function') {
    throw new Error('Không tìm thấy hàm load() trong @tensorflow-models/coco-ssd.');
  }

  const detector = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
  return {
    detect: (element, maxNumBoxes = 6, minScore = 0.28) =>
      detector.detect(element, maxNumBoxes, minScore),
    dispose: () => {
      try {
        detector.dispose();
      } catch {
        // Ignore disposal errors when WebGL context is already released
      }
    },
  };
}

export function selectPrimaryDetection(
  detections: DetectedObject[],
  frameWidth: number,
  frameHeight: number
): DetectedObject | null {
  if (frameWidth <= 0 || frameHeight <= 0 || detections.length === 0) {
    return null;
  }

  const frameArea = frameWidth * frameHeight;
  const centerX = frameWidth / 2;
  const centerY = frameHeight / 2;
  const maxHalfDiag = Math.hypot(centerX, centerY) || 1;

  let best: DetectedObject | null = null;
  let bestRank = -1;

  for (const det of detections) {
    const cls = det.class.toLowerCase().trim();
    if (IGNORED_COCO_CLASSES.has(cls) || det.score < 0.28) {
      continue;
    }

    const [x, y, w, h] = det.bbox;
    if (w <= 0 || h <= 0) continue;

    const areaRatio = (w * h) / frameArea;
    if (areaRatio < 0.012 || areaRatio > 0.88) {
      continue;
    }

    const boxCenterX = x + w / 2;
    const boxCenterY = y + h / 2;
    const distFromCenter = Math.hypot(boxCenterX - centerX, boxCenterY - centerY);
    const centerProximity = Math.max(0, 1 - distFromCenter / maxHalfDiag);
    const priorBonus = COCO_WASTE_PRIORS[cls] ? 0.15 : 0;

    const rank = det.score * (0.6 + 0.4 * centerProximity) + priorBonus;
    if (rank > bestRank) {
      bestRank = rank;
      best = det;
    }
  }

  return best;
}

export function expandSquareCropRect(
  bbox: [number, number, number, number],
  frameWidth: number,
  frameHeight: number,
  padRatio = 0.14
): [number, number, number, number] {
  const [bx, by, bw, bh] = bbox;
  const paddedW = bw * (1 + padRatio * 2);
  const paddedH = bh * (1 + padRatio * 2);
  const maxSide = Math.min(frameWidth, frameHeight);
  const side = Math.max(1, Math.min(Math.max(paddedW, paddedH), maxSide));

  const cx = bx + bw / 2;
  const cy = by + bh / 2;

  const clampedX = Math.max(0, Math.min(frameWidth - side, cx - side / 2));
  const clampedY = Math.max(0, Math.min(frameHeight - side, cy - side / 2));

  return [clampedX, clampedY, side, side];
}

export function fuseDetectionsWithClassifier(
  primary: DetectedObject | null,
  tmPredictions: PredictionItem[]
): PredictionItem[] {
  if (!primary || tmPredictions.length === 0) {
    return tmPredictions;
  }

  const categories = tmPredictions.map((item) => ({
    item,
    categoryId: resolveWasteGuide(item.className).categoryId,
  }));

  const priorSpec = COCO_WASTE_PRIORS[primary.class.toLowerCase().trim()];

  if (!priorSpec) {
    const adjusted = categories.map(({ item, categoryId }) => ({
      className: item.className,
      raw: categoryId === 'other' ? item.probability * 0.35 : item.probability,
    }));
    const sum = adjusted.reduce((acc, row) => acc + row.raw, 0);
    if (sum <= 0) return tmPredictions;
    return adjusted
      .map((row) => ({
        className: row.className,
        probability: Number((row.raw / sum).toFixed(4)),
      }))
      .sort((a, b) => b.probability - a.probability);
  }

  let bgProb = 0;
  let bestNonBgCategory: WasteCategoryId | null = null;
  let bestNonBgShare = 0;

  const nonBgSums = new Map<WasteCategoryId, number>();
  for (const { item, categoryId } of categories) {
    if (categoryId === 'other') {
      bgProb += item.probability;
    } else {
      const next = (nonBgSums.get(categoryId) ?? 0) + item.probability;
      nonBgSums.set(categoryId, next);
    }
  }

  const nonBgTotal = Math.max(0, 1 - bgProb);
  if (nonBgTotal > 0) {
    for (const [cat, share] of nonBgSums.entries()) {
      const normShare = share / nonBgTotal;
      if (normShare > bestNonBgShare) {
        bestNonBgShare = normShare;
        bestNonBgCategory = cat;
      }
    }
  }

  const tmSuppressed = categories.map(({ item, categoryId }) =>
    categoryId === 'other' ? item.probability * 0.06 : item.probability
  );
  const tmSuppressedSum = tmSuppressed.reduce((acc, val) => acc + val, 0);

  let priorWeight = 0.48 + 0.22 * Math.min(1, primary.score);
  if (bgProb > 0.55) {
    priorWeight = Math.max(priorWeight, 0.78);
  } else if (
    primary.class.toLowerCase().trim() === 'bottle' &&
    (bestNonBgCategory === 'glass' || bestNonBgCategory === 'metal') &&
    bestNonBgShare >= 0.75
  ) {
    priorWeight = Math.min(priorWeight, 0.35);
  }

  const categoryCounts = new Map<WasteCategoryId, number>();
  for (const { categoryId } of categories) {
    categoryCounts.set(categoryId, (categoryCounts.get(categoryId) ?? 0) + 1);
  }

  const priorRaw = categories.map(({ categoryId }) => {
    const count = categoryCounts.get(categoryId) ?? 1;
    return (priorSpec[categoryId] ?? 0) / count;
  });
  const priorSum = priorRaw.reduce((acc, val) => acc + val, 0);

  const combined = categories.map(({ item }, idx) => {
    const tmNorm = tmSuppressedSum > 0 ? tmSuppressed[idx] / tmSuppressedSum : item.probability;
    const priorNorm = priorSum > 0 ? priorRaw[idx] / priorSum : 0;
    return {
      className: item.className,
      raw: priorWeight * priorNorm + (1 - priorWeight) * tmNorm,
    };
  });

  const total = combined.reduce((acc, row) => acc + row.raw, 0);
  if (total <= 0) return tmPredictions;

  return combined
    .map((row) => ({
      className: row.className,
      probability: Number((row.raw / total).toFixed(4)),
    }))
    .sort((a, b) => b.probability - a.probability);
}

export function mapBboxToDisplayRect(
  bbox: [number, number, number, number],
  videoWidth: number,
  videoHeight: number,
  displayWidth: number,
  displayHeight: number,
  mirrored: boolean
): DisplayRect {
  if (videoWidth <= 0 || videoHeight <= 0 || displayWidth <= 0 || displayHeight <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const [bx, by, bw, bh] = bbox;
  const scale = Math.max(displayWidth / videoWidth, displayHeight / videoHeight);
  const scaledW = videoWidth * scale;
  const scaledH = videoHeight * scale;
  const offsetX = (displayWidth - scaledW) / 2;
  const offsetY = (displayHeight - scaledH) / 2;

  const rawX = bx * scale + offsetX;
  const rawY = by * scale + offsetY;
  const rectW = bw * scale;
  const rectH = bh * scale;

  const displayX = mirrored ? displayWidth - (rawX + rectW) : rawX;
  return {
    x: displayX,
    y: rawY,
    width: rectW,
    height: rectH,
  };
}
