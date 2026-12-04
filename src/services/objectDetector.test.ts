import { describe, it, expect } from 'vitest';
import {
  expandSquareCropRect,
  fuseDetectionsWithClassifier,
  getCocoLabelVi,
  mapBboxToDisplayRect,
  selectPrimaryDetection,
  type DetectedObject,
} from './objectDetector';
import type { PredictionItem } from '../types/waste';

const BASE_PREDS = (overrides: Partial<Record<string, number>>): PredictionItem[] => {
  const labels = [
    'Nhựa tái chế',
    'Giấy & Carton',
    'Thủy tinh',
    'Kim loại / Vỏ lon',
    'Rác hữu cơ',
    'Pin',
    'Nền / Vật lạ',
  ];
  return labels.map((className) => ({
    className,
    probability: overrides[className] ?? 0,
  }));
};

describe('selectPrimaryDetection', () => {
  it('filters out people, furniture, tiny noise, and picks centered waste object', () => {
    const detections: DetectedObject[] = [
      { class: 'person', score: 0.96, bbox: [50, 20, 400, 440] },
      { class: 'dining table', score: 0.85, bbox: [0, 200, 640, 280] },
      { class: 'bottle', score: 0.35, bbox: [10, 10, 15, 20] }, // too small (<1.2% area)
      { class: 'bottle', score: 0.72, bbox: [240, 140, 150, 220] },
    ];
    const picked = selectPrimaryDetection(detections, 640, 480);
    expect(picked?.class).toBe('bottle');
    expect(picked?.bbox).toEqual([240, 140, 150, 220]);
  });

  it('returns null when only ignored or low-score detections exist', () => {
    const detections: DetectedObject[] = [
      { class: 'person', score: 0.92, bbox: [100, 50, 300, 400] },
      { class: 'cup', score: 0.2, bbox: [260, 180, 100, 120] },
    ];
    expect(selectPrimaryDetection(detections, 640, 480)).toBeNull();
  });
});

describe('expandSquareCropRect', () => {
  it('returns a square crop clamped inside the frame', () => {
    const [x, y, w, h] = expandSquareCropRect([520, 380, 100, 90], 640, 480, 0.14);
    expect(w).toBe(h);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + w).toBeLessThanOrEqual(640);
    expect(y + h).toBeLessThanOrEqual(480);
  });
});

describe('fuseDetectionsWithClassifier', () => {
  it('overcomes background bias when COCO-SSD detects a foreground bottle', () => {
    const primary: DetectedObject = { class: 'bottle', score: 0.84, bbox: [200, 100, 160, 280] };
    const tm = BASE_PREDS({ 'Nền / Vật lạ': 0.92, 'Nhựa tái chế': 0.05, 'Thủy tinh': 0.03 });
    const fused = fuseDetectionsWithClassifier(primary, tm);
    expect(fused[0].className).toBe('Nhựa tái chế');
    expect(fused[0].probability).toBeGreaterThan(0.5);
    const total = fused.reduce((s, i) => s + i.probability, 0);
    expect(total).toBeCloseTo(1, 2);
  });

  it('preserves strong Thủy tinh prediction on a glass bottle', () => {
    const primary: DetectedObject = { class: 'bottle', score: 0.8, bbox: [200, 100, 160, 280] };
    const tm = BASE_PREDS({ 'Thủy tinh': 0.88, 'Nhựa tái chế': 0.08, 'Nền / Vật lạ': 0.04 });
    const fused = fuseDetectionsWithClassifier(primary, tm);
    expect(fused[0].className).toBe('Thủy tinh');
  });

  it('overcomes background bias when COCO-SSD detects a banana', () => {
    const primary: DetectedObject = { class: 'banana', score: 0.78, bbox: [180, 160, 220, 140] };
    const tm = BASE_PREDS({ 'Nền / Vật lạ': 0.95, 'Rác hữu cơ': 0.05 });
    const fused = fuseDetectionsWithClassifier(primary, tm);
    expect(fused[0].className).toBe('Rác hữu cơ');
    expect(fused[0].probability).toBeGreaterThan(0.8);
  });

  it('returns original predictions unchanged when no primary object is detected', () => {
    const tm = BASE_PREDS({ 'Nền / Vật lạ': 0.99, 'Pin': 0.01 });
    expect(fuseDetectionsWithClassifier(null, tm)).toBe(tm);
  });
});

describe('mapBboxToDisplayRect and getCocoLabelVi', () => {
  it('maps cover-scaled coordinates and mirrors horizontally when front camera is mirrored', () => {
    const unmirrored = mapBboxToDisplayRect([100, 120, 80, 100], 640, 480, 320, 240, false);
    expect(unmirrored).toEqual({ x: 50, y: 60, width: 40, height: 50 });

    const mirrored = mapBboxToDisplayRect([100, 120, 80, 100], 640, 480, 320, 240, true);
    expect(mirrored).toEqual({ x: 230, y: 60, width: 40, height: 50 });
  });

  it('returns Vietnamese labels for common COCO waste items', () => {
    expect(getCocoLabelVi('bottle')).toBe('Chai');
    expect(getCocoLabelVi('banana')).toBe('Chuối / Vỏ chuối');
  });
});
