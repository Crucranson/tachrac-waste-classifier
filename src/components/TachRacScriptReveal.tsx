import { useCallback, useEffect, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';

export type WordmarkEffectId =
  | 'pixel-appear'
  | 'scanline-sweep'
  | 'kinetic-split'
  | 'matrix-decode'
  | 'dot-halftone'
  | 'chromatic-glitch';

export interface WordmarkPreset {
  id: WordmarkEffectId;
  label: string;
  fontName: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  durationMs: number;
}

export const WORDMARK_PRESETS: WordmarkPreset[] = [
  {
    id: 'pixel-appear',
    label: 'Pixel Appear',
    fontName: 'Syne',
    fontFamily: '"Syne", "Manrope", system-ui, sans-serif',
    fontSize: 76,
    fontWeight: 700,
    durationMs: 2400,
  },
  {
    id: 'scanline-sweep',
    label: 'Scanline Sweep',
    fontName: 'Space Grotesk',
    fontFamily: '"Space Grotesk", "Manrope", system-ui, sans-serif',
    fontSize: 80,
    fontWeight: 700,
    durationMs: 2100,
  },
  {
    id: 'kinetic-split',
    label: 'Kinetic Split',
    fontName: 'Fraunces',
    fontFamily: '"Fraunces", Georgia, serif',
    fontSize: 82,
    fontWeight: 700,
    durationMs: 1900,
  },
  {
    id: 'matrix-decode',
    label: 'Matrix Decode',
    fontName: 'JetBrains Mono',
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontSize: 70,
    fontWeight: 700,
    durationMs: 2000,
  },
  {
    id: 'dot-halftone',
    label: 'Dot Halftone',
    fontName: 'Bricolage Grotesque',
    fontFamily: '"Bricolage Grotesque", "Manrope", system-ui, sans-serif',
    fontSize: 80,
    fontWeight: 700,
    durationMs: 2200,
  },
  {
    id: 'chromatic-glitch',
    label: 'Chromatic Glitch',
    fontName: 'Silkscreen',
    fontFamily: '"Silkscreen", "JetBrains Mono", monospace',
    fontSize: 58,
    fontWeight: 700,
    durationMs: 1850,
  },
];

interface SamplePoint {
  x: number;
  y: number;
}

interface RisingSquare {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  age: number;
  maxAge: number;
  seed: number;
  color: string;
}

interface GridCell {
  x: number;
  y: number;
  threshold: number;
  color: string;
}

const WORDMARK_TEXT = 'TachRac';
const PRESET_STORAGE_KEY = 'tachrac-wordmark-preset-v1';
const LOGICAL_WIDTH = 500;
const LOGICAL_HEIGHT = 144;
const BASELINE_Y = 104;
const SQUARE_COLORS = ['#dafa9c', '#bef264', '#86efac', '#ffffff'];
const DECODE_GLYPHS = '01#@%&*+/<>[]ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

/** Deterministic pseudo-random value in [0, 1) */
function hashCell(x: number, y: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function getSteppedCellSize(eased: number): number {
  if (eased < 0.24) return 12;
  if (eased < 0.46) return 8;
  if (eased < 0.68) return 5;
  if (eased < 0.86) return 3;
  return 1;
}

export function pickNextPresetIndex(
  lastIndex: number | null,
  total: number,
  rng: () => number = Math.random
): number {
  if (total <= 1) return 0;
  const candidates: number[] = [];
  for (let i = 0; i < total; i += 1) {
    if (i !== lastIndex) candidates.push(i);
  }
  const idx = Math.floor(clamp(rng(), 0, 0.999999) * candidates.length);
  return candidates[idx] ?? 0;
}

function readInitialPresetIndex(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(PRESET_STORAGE_KEY);
    const parsed = raw !== null ? Number.parseInt(raw, 10) : Number.NaN;
    const lastIndex =
      Number.isInteger(parsed) && parsed >= 0 && parsed < WORDMARK_PRESETS.length
        ? parsed
        : null;
    const next = pickNextPresetIndex(lastIndex, WORDMARK_PRESETS.length);
    window.localStorage.setItem(PRESET_STORAGE_KEY, String(next));
    return next;
  } catch {
    return pickNextPresetIndex(null, WORDMARK_PRESETS.length);
  }
}

function persistPresetIndex(index: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRESET_STORAGE_KEY, String(index));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

function makeWordmarkGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
  const centerX = LOGICAL_WIDTH / 2;
  const grad = ctx.createLinearGradient(centerX - 185, 32, centerX + 185, BASELINE_Y);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.58, '#ecfccb');
  grad.addColorStop(1, '#dafa9c');
  return grad;
}

function drawAccentRule(ctx: CanvasRenderingContext2D, progress = 1): void {
  const centerX = LOGICAL_WIDTH / 2;
  const half = 156 * clamp(progress, 0, 1);
  ctx.save();
  ctx.shadowColor = 'rgba(218, 250, 156, 0.32)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = 'rgba(218, 250, 156, 0.65)';
  if (half > 1) {
    ctx.fillRect(centerX - half, BASELINE_Y + 13, half * 2, 2);
  }
  if (progress > 0.7) {
    ctx.fillRect(centerX - 163, BASELINE_Y + 12, 3, 4);
    ctx.fillRect(centerX + 160, BASELINE_Y + 12, 3, 4);
  }
  ctx.restore();
}

function buildSharpScriptCanvas(
  dpr: number,
  preset: WordmarkPreset
): {
  canvas: HTMLCanvasElement;
  points: SamplePoint[];
  tiers: Map<number, GridCell[]>;
  halftoneCells: GridCell[];
} {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, points: [], tiers: new Map(), halftoneCells: [] };
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.font = `${preset.fontWeight} ${preset.fontSize}px ${preset.fontFamily}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  const centerX = LOGICAL_WIDTH / 2;
  ctx.shadowColor = 'rgba(218, 250, 156, 0.32)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = makeWordmarkGradient(ctx);
  ctx.fillText(WORDMARK_TEXT, centerX, BASELINE_Y);

  drawAccentRule(ctx, 1);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const points: SamplePoint[] = [];
  const sampleStep = Math.max(3, Math.round(4 * dpr));
  for (let py = 0; py < canvas.height; py += sampleStep) {
    for (let px = 0; px < canvas.width; px += sampleStep) {
      const alpha = imgData[(py * canvas.width + px) * 4 + 3];
      if (alpha > 110) {
        points.push({ x: px / dpr, y: py / dpr });
      }
    }
  }

  const tiers = new Map<number, GridCell[]>();
  if (preset.id === 'pixel-appear') {
    for (const size of [12, 8, 5, 3]) {
      const cells: GridCell[] = [];
      for (let ly = 0; ly < LOGICAL_HEIGHT; ly += size) {
        for (let lx = 0; lx < LOGICAL_WIDTH; lx += size) {
          const sx = Math.min(canvas.width - 1, Math.round((lx + size * 0.5) * dpr));
          const sy = Math.min(canvas.height - 1, Math.round((ly + size * 0.5) * dpr));
          const idx = (sy * canvas.width + sx) * 4;
          if (imgData[idx + 3] > 65) {
            const sweep = (lx / LOGICAL_WIDTH) * 0.34;
            const jitter = hashCell(lx, ly) * 0.38;
            const color = SQUARE_COLORS[Math.floor(hashCell(ly, lx) * SQUARE_COLORS.length)];
            cells.push({ x: lx, y: ly, threshold: sweep + jitter, color });
          }
        }
      }
      tiers.set(size, cells);
    }
  }

  const halftoneCells: GridCell[] = [];
  if (preset.id === 'dot-halftone') {
    const step = 6;
    for (let ly = 0; ly < LOGICAL_HEIGHT; ly += step) {
      for (let lx = 0; lx < LOGICAL_WIDTH; lx += step) {
        const sx = Math.min(canvas.width - 1, Math.round((lx + step * 0.5) * dpr));
        const sy = Math.min(canvas.height - 1, Math.round((ly + step * 0.5) * dpr));
        const idx = (sy * canvas.width + sx) * 4;
        if (imgData[idx + 3] > 75) {
          const distFromCenter = Math.hypot(
            (lx - LOGICAL_WIDTH / 2) / (LOGICAL_WIDTH / 2),
            (ly - 72) / 72
          );
          const threshold = clamp(distFromCenter * 0.36 + hashCell(lx, ly) * 0.24, 0, 0.62);
          const color = SQUARE_COLORS[Math.floor(hashCell(lx * 3, ly * 5) * SQUARE_COLORS.length)];
          halftoneCells.push({ x: lx + step * 0.5, y: ly + step * 0.5, threshold, color });
        }
      }
    }
  }

  return { canvas, points, tiers, halftoneCells };
}

const PERIPHERAL_GLINTS = [
  { left: '6%', top: '18%', delay: '0.2s' },
  { left: '14%', top: '76%', delay: '1.1s' },
  { left: '84%', top: '20%', delay: '2.0s' },
  { left: '92%', top: '68%', delay: '2.9s' },
  { left: '72%', top: '14%', delay: '3.7s' },
  { left: '26%', top: '15%', delay: '4.4s' },
];

export function TachRacScriptReveal() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [presetIndex, setPresetIndex] = useState<number>(readInitialPresetIndex);
  const [playNonce, setPlayNonce] = useState(0);
  const [isSettled, setIsSettled] = useState(false);

  const activePreset = WORDMARK_PRESETS[presetIndex] ?? WORDMARK_PRESETS[0];

  const cycleNextPreset = useCallback(() => {
    setIsSettled(false);
    setPresetIndex((prev) => {
      const next = (prev + 1) % WORDMARK_PRESETS.length;
      persistPresetIndex(next);
      return next;
    });
    setPlayNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const preset = WORDMARK_PRESETS[presetIndex] ?? WORDMARK_PRESETS[0];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isHeadlessShot =
      /HeadlessChrome/.test(navigator.userAgent) &&
      document.documentElement.dataset.motion !== 'live' &&
      playNonce === 0;

    const runAnimation = () => {
      if (cancelled) return;

      const { canvas: sharpCanvas, points, tiers, halftoneCells } = buildSharpScriptCanvas(
        dpr,
        preset
      );

      if (reducedMotion || isHeadlessShot) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(sharpCanvas, 0, 0);
        setIsSettled(true);
        return;
      }

      const squares: RisingSquare[] = [];
      let startTime: number | null = null;
      let lastEmit = 0;

      const spawnSquare = (count: number, boostUp: number) => {
        if (points.length === 0) return;
        for (let i = 0; i < count; i++) {
          const pt = points[Math.floor(Math.random() * points.length)];
          squares.push({
            x: pt.x + (Math.random() - 0.5) * 6,
            y: pt.y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -(0.65 + Math.random() * 1.2 + boostUp),
            size: Math.floor(3 + Math.random() * 5),
            alpha: 0.78 + Math.random() * 0.22,
            age: 0,
            maxAge: 950 + Math.random() * 850,
            seed: Math.random() * Math.PI * 2,
            color: SQUARE_COLORS[Math.floor(Math.random() * SQUARE_COLORS.length)],
          });
        }
      };

      if (preset.id === 'pixel-appear') {
        spawnSquare(20, 0.2);
      }

      // Pre-measure character x-positions for kinetic-split and matrix-decode
      ctx.save();
      ctx.font = `${preset.fontWeight} ${preset.fontSize}px ${preset.fontFamily}`;
      const totalTextWidth = ctx.measureText(WORDMARK_TEXT).width;
      const charPositions: Array<{ ch: string; x: number; w: number }> = [];
      let cursorX = LOGICAL_WIDTH / 2 - totalTextWidth / 2;
      for (const ch of WORDMARK_TEXT) {
        const w = ctx.measureText(ch).width;
        charPositions.push({ ch, x: cursorX, w });
        cursorX += w;
      }
      ctx.restore();

      let prevTime = performance.now();

      const frame = (now: number) => {
        if (cancelled) return;
        if (startTime === null) startTime = now;
        const dt = Math.min(40, now - prevTime);
        prevTime = now;

        const elapsed = now - startTime;
        const linear = clamp(elapsed / preset.durationMs, 0, 1);
        const eased = easeOutCubic(linear);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (preset.id === 'pixel-appear') {
          const cellSize = getSteppedCellSize(eased);
          const mosaicCells = tiers.get(cellSize);
          const mosaicAlpha =
            linear < 1 ? clamp(1 - Math.max(0, eased - 0.58) / 0.42, 0, 1) : 0;

          if (mosaicCells && mosaicAlpha > 0.01) {
            const innerSize = Math.max(1, Math.round(cellSize * 0.84));
            ctx.save();
            ctx.scale(dpr, dpr);
            for (let i = 0; i < mosaicCells.length; i++) {
              const cell = mosaicCells[i];
              const delta = eased - cell.threshold;
              if (delta < 0) continue;
              const tierAlpha = delta < 0.1 ? 0.14 : delta < 0.22 ? 0.45 : 1;
              ctx.globalAlpha = tierAlpha * mosaicAlpha;
              ctx.fillStyle = cell.color;
              ctx.fillRect(cell.x, cell.y, innerSize, innerSize);
            }
            ctx.restore();
          }

          const sharpAlpha = clamp((eased - 0.46) / 0.54, 0, 1);
          if (sharpAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = sharpAlpha;
            if (eased < 0.94 && 'filter' in ctx) {
              const haloBlur = (1 - sharpAlpha) * 3;
              if (haloBlur > 0.15) {
                ctx.filter = `blur(${haloBlur.toFixed(1)}px)`;
              }
            }
            ctx.drawImage(sharpCanvas, 0, 0);
            ctx.restore();
          }

          if (elapsed < preset.durationMs * 0.95 && now - lastEmit >= 45) {
            lastEmit = now;
            spawnSquare(eased < 0.62 ? 3 : 2, (1 - eased) * 0.35);
          }

          ctx.save();
          ctx.scale(dpr, dpr);
          for (let i = squares.length - 1; i >= 0; i--) {
            const sq = squares[i];
            sq.age += dt;
            if (sq.age >= sq.maxAge || sq.y < -sq.size) {
              squares.splice(i, 1);
              continue;
            }
            const stepScale = dt / 16.67;
            sq.x += (sq.vx + Math.sin(sq.age * 0.005 + sq.seed) * 0.2) * stepScale;
            sq.y += sq.vy * stepScale;

            const lifePct = sq.age / sq.maxAge;
            const fadeIn = clamp(lifePct / 0.12, 0, 1);
            const fadeOut = clamp((1 - lifePct) / 0.42, 0, 1);

            ctx.globalAlpha = sq.alpha * fadeIn * fadeOut;
            ctx.fillStyle = sq.color;
            ctx.fillRect(Math.round(sq.x), Math.round(sq.y), sq.size, sq.size);
          }
          ctx.restore();
        } else if (preset.id === 'scanline-sweep') {
          const sweepX = 48 + eased * (LOGICAL_WIDTH - 96);

          // Ghost wireframe outline ahead of the scanner beam
          if (linear < 0.95) {
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.font = `${preset.fontWeight} ${preset.fontSize}px ${preset.fontFamily}`;
            ctx.textBaseline = 'alphabetic';
            ctx.textAlign = 'center';
            ctx.strokeStyle = `rgba(218, 250, 156, ${(1 - eased) * 0.32})`;
            ctx.lineWidth = 1.25;
            ctx.strokeText(WORDMARK_TEXT, LOGICAL_WIDTH / 2, BASELINE_Y);
            ctx.restore();
          }

          // Revealed sharp text behind beam
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, Math.round(sweepX * dpr), canvas.height);
          ctx.clip();
          ctx.drawImage(sharpCanvas, 0, 0);
          ctx.restore();

          // Glowing scanner laser beam + ticks
          if (linear < 0.98) {
            const beamAlpha = clamp((1 - linear) * 4.5, 0, 1);
            ctx.save();
            ctx.scale(dpr, dpr);
            const trail = ctx.createLinearGradient(sweepX - 42, 0, sweepX + 4, 0);
            trail.addColorStop(0, 'rgba(218, 250, 156, 0)');
            trail.addColorStop(1, `rgba(218, 250, 156, ${0.32 * beamAlpha})`);
            ctx.fillStyle = trail;
            ctx.fillRect(sweepX - 42, 22, 42, 102);

            ctx.fillStyle = `rgba(218, 250, 156, ${0.95 * beamAlpha})`;
            ctx.fillRect(sweepX - 1, 20, 2.5, 106);
            ctx.fillRect(sweepX - 6, 20, 12, 2);
            ctx.fillRect(sweepX - 6, 124, 12, 2);
            ctx.restore();
          }
        } else if (preset.id === 'kinetic-split') {
          if (linear >= 1) {
            ctx.drawImage(sharpCanvas, 0, 0);
          } else {
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.font = `${preset.fontWeight} ${preset.fontSize}px ${preset.fontFamily}`;
            ctx.textBaseline = 'alphabetic';
            ctx.textAlign = 'left';

            const grad = makeWordmarkGradient(ctx);
            // Clip box at baseline so letters emerge cleanly from an invisible slot
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, LOGICAL_WIDTH, BASELINE_Y + 10);
            ctx.clip();

            charPositions.forEach((item, idx) => {
              const delay = idx * 0.075;
              const local = clamp((linear - delay) / 0.52, 0, 1);
              if (local <= 0) return;
              const lift = (1 - easeOutBack(local)) * 68;
              ctx.save();
              ctx.globalAlpha = clamp(local * 1.6, 0, 1);
              ctx.shadowColor = 'rgba(218, 250, 156, 0.3)';
              ctx.shadowBlur = 14;
              ctx.fillStyle = grad;
              ctx.fillText(item.ch, item.x, BASELINE_Y + lift);
              ctx.restore();
            });
            ctx.restore();

            drawAccentRule(ctx, easeOutCubic(clamp((linear - 0.35) / 0.55, 0, 1)));
            ctx.restore();
          }
        } else if (preset.id === 'matrix-decode') {
          if (linear >= 1) {
            ctx.drawImage(sharpCanvas, 0, 0);
          } else {
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.font = `${preset.fontWeight} ${preset.fontSize}px ${preset.fontFamily}`;
            ctx.textBaseline = 'alphabetic';
            ctx.textAlign = 'left';
            const grad = makeWordmarkGradient(ctx);
            const tick = Math.floor(elapsed / 55);

            charPositions.forEach((item, idx) => {
              const lockAt = 0.18 + (idx / WORDMARK_TEXT.length) * 0.68;
              const startAt = idx * 0.04;
              if (linear < startAt) return;

              const locked = linear >= lockAt;
              const glyph = locked
                ? item.ch
                : DECODE_GLYPHS[(tick * 7 + idx * 13) % DECODE_GLYPHS.length];

              ctx.save();
              if (locked) {
                ctx.shadowColor = 'rgba(218, 250, 156, 0.32)';
                ctx.shadowBlur = 14;
                ctx.fillStyle = grad;
              } else {
                ctx.fillStyle = 'rgba(218, 250, 156, 0.72)';
              }
              ctx.fillText(glyph, item.x, BASELINE_Y);
              ctx.restore();
            });

            drawAccentRule(ctx, eased);
            ctx.restore();
          }
        } else if (preset.id === 'dot-halftone') {
          const dotsAlpha = linear < 1 ? clamp(1 - Math.max(0, eased - 0.62) / 0.38, 0, 1) : 0;
          if (dotsAlpha > 0.01) {
            ctx.save();
            ctx.scale(dpr, dpr);
            for (let i = 0; i < halftoneCells.length; i++) {
              const cell = halftoneCells[i];
              const local = clamp((eased - cell.threshold) / 0.34, 0, 1);
              if (local <= 0) continue;
              const r = 0.6 + easeOutCubic(local) * 2.55;
              ctx.globalAlpha = local * dotsAlpha;
              ctx.fillStyle = cell.color;
              ctx.beginPath();
              ctx.arc(cell.x, cell.y, r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          const sharpAlpha = clamp((eased - 0.5) / 0.5, 0, 1);
          if (sharpAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = sharpAlpha;
            ctx.drawImage(sharpCanvas, 0, 0);
            ctx.restore();
          }
        } else {
          // chromatic-glitch: crisp horizontal slice-shifts that snap into sharp wordmark
          if (linear >= 0.94) {
            ctx.drawImage(sharpCanvas, 0, 0);
          } else {
            const intensity = Math.pow(1 - linear, 1.6);
            const burst = Math.sin(elapsed * 0.045) > -0.25 ? intensity : intensity * 0.25;
            const shift = Math.round(burst * 14 * dpr);

            // Subtle lime & white ghost offsets
            ctx.save();
            ctx.globalAlpha = 0.42 * intensity;
            ctx.drawImage(sharpCanvas, -shift, 0);
            ctx.globalAlpha = 0.35 * intensity;
            ctx.drawImage(sharpCanvas, shift, 0);
            ctx.restore();

            // Horizontal glitch slices
            const slices = 7;
            const sliceH = Math.ceil(canvas.height / slices);
            for (let s = 0; s < slices; s++) {
              const sy = s * sliceH;
              const sh = Math.min(sliceH, canvas.height - sy);
              const rand = hashCell(s + Math.floor(elapsed / 48), s * 3.1) - 0.5;
              const dx = Math.round(rand * 28 * burst * dpr);
              ctx.drawImage(sharpCanvas, 0, sy, canvas.width, sh, dx, sy, canvas.width, sh);
            }
          }
        }

        if (linear < 1 || squares.length > 0) {
          rafRef.current = requestAnimationFrame(frame);
        } else {
          setIsSettled(true);
        }
      };

      rafRef.current = requestAnimationFrame(frame);
    };

    const waitFont = async () => {
      if (document.fonts?.load) {
        try {
          await Promise.race([
            document.fonts.load(`${preset.fontWeight} ${preset.fontSize}px "${preset.fontName}"`),
            new Promise((resolve) => setTimeout(resolve, 600)),
          ]);
        } catch {
          // Proceed with fallback font metrics
        }
      }
      runAnimation();
    };

    void waitFont();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [presetIndex, playNonce]);

  return (
    <div className="tr-script-stage">
      <div
        className="tr-script-frame"
        role="button"
        tabIndex={0}
        onClick={cycleNextPreset}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            cycleNextPreset();
          }
        }}
        title="Nhấn để đổi hiệu ứng & font chữ TachRac"
        aria-label="Đổi hiệu ứng và font chữ TachRac"
      >
        <div className="tr-script-cells" aria-hidden="true" />
        <div className="tr-script-glints" aria-hidden="true">
          {PERIPHERAL_GLINTS.map((g, i) => (
            <span
              key={i}
              className="tr-px-glint"
              style={{ left: g.left, top: g.top, animationDelay: g.delay }}
            />
          ))}
        </div>
        <canvas
          ref={canvasRef}
          className="tr-script-canvas"
          role="img"
          aria-label={`Chữ TachRac với hiệu ứng ${activePreset.label} và font ${activePreset.fontName}`}
        />
      </div>
      <div className="tr-script-meta">
        <span className="tr-script-caption">
          <svg
            className="tr-px-icon"
            viewBox="0 0 8 8"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path
              opacity="0.14"
              fill="currentColor"
              d="M0.07 0.07h.86v.86H0.07z M7.07 0.07h.86v.86H7.07z M0.07 7.07h.86v.86H0.07z M7.07 7.07h.86v.86H7.07z"
            />
            <path
              opacity="0.45"
              fill="currentColor"
              d="M1.07 1.07h.86v.86H1.07z M6.07 1.07h.86v.86H6.07z M1.07 6.07h.86v.86H1.07z M6.07 6.07h.86v.86H6.07z"
            />
            <path
              opacity="1"
              fill="currentColor"
              d="M3.07 2.07h1.86v.86H3.07z M2.07 3.07h3.86v1.86H2.07z M3.07 5.07h1.86v.86H3.07z"
            />
          </svg>
          {activePreset.label} · {activePreset.fontName}
        </span>
        {isSettled ? (
          <button
            type="button"
            className="tr-replay-btn"
            onClick={cycleNextPreset}
            aria-label="Đổi sang hiệu ứng và font chữ tiếp theo"
          >
            <Shuffle size={13} aria-hidden="true" />
            Đổi hiệu ứng
          </button>
        ) : null}
      </div>
    </div>
  );
}
