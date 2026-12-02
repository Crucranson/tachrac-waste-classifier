import { describe, expect, it } from 'vitest';
import { clampVideoTime, getChapterIndex, renderVideoFrame } from './VideoGuidePlayer';

function createMockCanvasContext() {
  const texts: string[] = [];
  const noop = () => {};
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    globalAlpha: 1,
    save: noop,
    restore: noop,
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    fillText: (text: string) => {
      texts.push(text);
    },
  } as unknown as CanvasRenderingContext2D;

  return { ctx, texts };
}

describe('VideoGuidePlayer helpers', () => {
  it('clamps negative, non-finite, and overflow timestamps to [0, 24]', () => {
    expect(clampVideoTime(-0.0045)).toBe(0);
    expect(clampVideoTime(-10)).toBe(0);
    expect(clampVideoTime(Number.NaN)).toBe(0);
    expect(clampVideoTime(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampVideoTime(12.5)).toBe(12.5);
    expect(clampVideoTime(30)).toBe(24);
  });

  it('computes valid chapter index across negative, mid, and end timestamps', () => {
    expect(getChapterIndex(-0.0045)).toBe(0);
    expect(getChapterIndex(-6)).toBe(0);
    expect(getChapterIndex(0)).toBe(0);
    expect(getChapterIndex(5.99)).toBe(0);
    expect(getChapterIndex(6)).toBe(1);
    expect(getChapterIndex(12)).toBe(2);
    expect(getChapterIndex(18)).toBe(3);
    expect(getChapterIndex(24)).toBe(3);
    expect(getChapterIndex(100)).toBe(3);
  });

  it('renders every frame safely without throwing on negative or NaN timestamps', () => {
    for (const ts of [-0.0045, 0, 6, 12, 18, 24, Number.NaN]) {
      const { ctx, texts } = createMockCanvasContext();
      expect(() => renderVideoFrame(ctx, ts)).not.toThrow();
      expect(texts.length).toBeGreaterThan(0);
    }
  });

  it('displays Pin and Nền / Vật lạ (without Nguy hại) in Scene 1 and Scene 4', () => {
    const scene1 = createMockCanvasContext();
    renderVideoFrame(scene1.ctx, 1);
    expect(scene1.texts).toContain('Pin');
    expect(scene1.texts).toContain('Nền / Vật lạ');
    expect(scene1.texts.some((t) => /nguy hại/i.test(t))).toBe(false);

    const scene4 = createMockCanvasContext();
    renderVideoFrame(scene4.ctx, 20);
    expect(scene4.texts).toContain('Pin · Đỏ');
    expect(scene4.texts).toContain('Nền / Vật lạ · Xám');
    expect(scene4.texts.some((t) => /nguy hại/i.test(t))).toBe(false);
  });
});
