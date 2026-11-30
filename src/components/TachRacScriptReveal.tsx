import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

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

const LOGICAL_WIDTH = 500;
const LOGICAL_HEIGHT = 144;
const REVEAL_DURATION_MS = 2400;
const SQUARE_COLORS = ['#dafa9c', '#bef264', '#86efac', '#ffffff'];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

/** Deterministic pseudo-random value in [0, 1) for stable pixel-appear ordering */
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

function buildSharpScriptCanvas(dpr: number): {
  canvas: HTMLCanvasElement;
  points: SamplePoint[];
  tiers: Map<number, GridCell[]>;
} {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, points: [], tiers: new Map() };
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.font = '700 76px "Syne", "Manrope", system-ui, sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  const text = 'TachRac';
  const centerX = LOGICAL_WIDTH / 2;
  const baselineY = 104;

  const grad = ctx.createLinearGradient(centerX - 185, 32, centerX + 185, baselineY);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.58, '#ecfccb');
  grad.addColorStop(1, '#dafa9c');

  ctx.shadowColor = 'rgba(218, 250, 156, 0.32)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = grad;
  ctx.fillText(text, centerX, baselineY);

  // Clean hairline accent beneath the wordmark with subtle pixel end caps
  ctx.shadowBlur = 6;
  ctx.fillStyle = 'rgba(218, 250, 156, 0.65)';
  ctx.fillRect(centerX - 156, baselineY + 13, 312, 2);
  ctx.fillRect(centerX - 163, baselineY + 12, 3, 4);
  ctx.fillRect(centerX + 160, baselineY + 12, 3, 4);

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

  // Pre-build kryo.to-inspired discrete pixel cell tiers (0.84 fill + 0.16 grid gap)
  const tiers = new Map<number, GridCell[]>();
  for (const size of [12, 8, 5, 3]) {
    const cells: GridCell[] = [];
    for (let ly = 0; ly < LOGICAL_HEIGHT; ly += size) {
      for (let lx = 0; lx < LOGICAL_WIDTH; lx += size) {
        const sx = Math.min(canvas.width - 1, Math.round((lx + size * 0.5) * dpr));
        const sy = Math.min(canvas.height - 1, Math.round((ly + size * 0.5) * dpr));
        const idx = (sy * canvas.width + sx) * 4;
        if (imgData[idx + 3] > 65) {
          // Sweep lightly left-to-right + staggered scatter threshold (0.04..0.72)
          const sweep = (lx / LOGICAL_WIDTH) * 0.34;
          const jitter = hashCell(lx, ly) * 0.38;
          const color = SQUARE_COLORS[Math.floor(hashCell(ly, lx) * SQUARE_COLORS.length)];
          cells.push({
            x: lx,
            y: ly,
            threshold: sweep + jitter,
            color,
          });
        }
      }
    }
    tiers.set(size, cells);
  }

  return { canvas, points, tiers };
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
  const [playNonce, setPlayNonce] = useState(0);
  const [isSettled, setIsSettled] = useState(false);

  const replay = useCallback(() => {
    setIsSettled(false);
    setPlayNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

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

      const { canvas: sharpCanvas, points, tiers } = buildSharpScriptCanvas(dpr);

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

      spawnSquare(20, 0.2);

      let prevTime = performance.now();

      const frame = (now: number) => {
        if (cancelled) return;
        if (startTime === null) startTime = now;
        const dt = Math.min(40, now - prevTime);
        prevTime = now;

        const elapsed = now - startTime;
        const linear = clamp(elapsed / REVEAL_DURATION_MS, 0, 1);
        const eased = easeOutCubic(linear);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Stepped crispEdges pixel-appear layer (0.14 / 0.45 / 1.0 kryo.to opacity tiers)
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

            // Discrete 3-step kryo.to opacity tiers: 0.14 -> 0.45 -> 1.0
            const tierAlpha = delta < 0.1 ? 0.14 : delta < 0.22 ? 0.45 : 1;
            ctx.globalAlpha = tierAlpha * mosaicAlpha;
            ctx.fillStyle = cell.color;
            ctx.fillRect(cell.x, cell.y, innerSize, innerSize);
          }
          ctx.restore();
        }

        // 2. Clearer crossfade into crystal-sharp TachRac script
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

        // 3. Emit crisp small pixel squares rising upward from the strokes
        if (elapsed < REVEAL_DURATION_MS * 0.95 && now - lastEmit >= 45) {
          lastEmit = now;
          const batch = eased < 0.62 ? 3 : 2;
          spawnSquare(batch, (1 - eased) * 0.35);
        }

        // 4. Render rising pixel squares cleanly aligned to integer pixel grid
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
            document.fonts.load('700 76px "Syne"'),
            new Promise((resolve) => setTimeout(resolve, 450)),
          ]);
        } catch {
          // Proceed with fallback sans-serif font metrics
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
  }, [playNonce]);

  return (
    <div className="tr-script-stage">
      <div
        className="tr-script-frame"
        data-glow="edge-glow"
        role="button"
        tabIndex={0}
        onClick={replay}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            replay();
          }
        }}
        title="Nhấn để phát lại hiệu ứng pixel TachRac"
        aria-label="Phát lại hiệu ứng pixel TachRac"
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
          aria-label="Hiệu ứng pixel chữ TachRac hiện rõ cùng các ô vuông nhỏ bay lên"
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
          Pixel Appear
        </span>
        {isSettled ? (
          <button
            type="button"
            className="tr-replay-btn"
            onClick={replay}
            aria-label="Phát lại hiệu ứng pixel appear"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Phát lại
          </button>
        ) : null}
      </div>
    </div>
  );
}
