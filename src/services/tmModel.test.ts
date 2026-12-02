import { describe, it, expect } from 'vitest';
import {
  normalizeModelUrl,
  validateModelFiles,
  createDemoModel,
  predictFromElement,
} from './tmModel';

describe('normalizeModelUrl', () => {
  it('adds trailing slash and appends model.json / metadata.json', () => {
    expect(
      normalizeModelUrl('  https://teachablemachine.withgoogle.com/models/abc123  ')
    ).toEqual({
      modelUrl: 'https://teachablemachine.withgoogle.com/models/abc123/model.json',
      metadataUrl: 'https://teachablemachine.withgoogle.com/models/abc123/metadata.json',
    });
  });

  it('handles URLs already ending with /model.json', () => {
    expect(normalizeModelUrl('https://example.com/my-model/model.json')).toEqual({
      modelUrl: 'https://example.com/my-model/model.json',
      metadataUrl: 'https://example.com/my-model/metadata.json',
    });
  });

  it('throws clear error for empty or invalid URLs', () => {
    expect(() => normalizeModelUrl('')).toThrow();
    expect(() => normalizeModelUrl('not-a-url')).toThrow();
    expect(() => normalizeModelUrl('ftp://example.com/model')).toThrow();
  });
});

describe('validateModelFiles', () => {
  it('extracts model.json, metadata.json, and weights.bin regardless of order', () => {
    const files = [
      new File(['{}'], 'metadata.json'),
      new File(['bin'], 'weights.bin'),
      new File(['{}'], 'model.json'),
    ];
    const res = validateModelFiles(files);
    expect(res.modelFile.name).toBe('model.json');
    expect(res.weightsFile.name).toBe('weights.bin');
    expect(res.metadataFile.name).toBe('metadata.json');
  });

  it('throws listing exact missing required file names', () => {
    const files = [new File(['{}'], 'model.json')];
    expect(() => validateModelFiles(files)).toThrow(/metadata\.json/);
    expect(() => validateModelFiles(files)).toThrow(/weights\.bin/);
  });
});

describe('createDemoModel and predictFromElement', () => {
  it('returns sorted predictions across all 7 built-in classes summing to approximately 1', async () => {
    const demo = createDemoModel();
    const fakeEl = { width: 320, height: 240 } as HTMLCanvasElement;
    const preds = await predictFromElement(demo, fakeEl);
    expect(preds.length).toBe(7);
    for (let i = 1; i < preds.length; i += 1) {
      expect(preds[i - 1].probability).toBeGreaterThanOrEqual(preds[i].probability);
    }
    const total = preds.reduce((acc, item) => acc + item.probability, 0);
    expect(total).toBeCloseTo(1, 2);
  });

  it('matches known sample waste image paths to their corresponding categories', async () => {
    const demo = createDemoModel();
    const cases = [
      { src: 'demo/pet-bottle.svg', expected: 'Nhựa tái chế' },
      { src: 'demo/glass-jar.svg', expected: 'Thủy tinh' },
      { src: 'demo/used-battery.svg', expected: 'Pin' },
      { src: 'demo/background-object.svg', expected: 'Nền / Vật lạ' },
    ];

    for (const item of cases) {
      const fakeImg = { width: 224, height: 224, src: item.src } as HTMLImageElement;
      const preds = await predictFromElement(demo, fakeImg);
      expect(preds[0].className).toBe(item.expected);
      expect(preds[0].probability).toBeGreaterThan(0.7);
      const total = preds.reduce((acc, row) => acc + row.probability, 0);
      expect(total).toBeCloseTo(1, 2);
    }
  });
});
