import { describe, expect, it } from 'vitest';
import { WORDMARK_PRESETS, pickNextPresetIndex } from './TachRacScriptReveal';

describe('TachRacScriptReveal presets', () => {
  it('provides 6 unique effect presets with distinct fonts', () => {
    expect(WORDMARK_PRESETS).toHaveLength(6);
    const ids = new Set(WORDMARK_PRESETS.map((p) => p.id));
    const fonts = new Set(WORDMARK_PRESETS.map((p) => p.fontName));
    expect(ids.size).toBe(6);
    expect(fonts.size).toBe(6);
  });

  it('never repeats the previous preset index on refresh', () => {
    for (let last = 0; last < WORDMARK_PRESETS.length; last += 1) {
      for (const sample of [0, 0.15, 0.4, 0.72, 0.99]) {
        const next = pickNextPresetIndex(last, WORDMARK_PRESETS.length, () => sample);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(WORDMARK_PRESETS.length);
        expect(next).not.toBe(last);
      }
    }
  });
});
