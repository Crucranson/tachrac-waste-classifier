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

function buildSharpScriptCanvas(dpr: number): {
  canvas: HTMLCanvasElement;
  points: SamplePoint[];
} {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, points: [] };
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  // Use calligraphic cursive ("chữ thảo") centered cleanly with headroom for rising squares
  ctx.font = '700 102px "Dancing Script", "Brush Script MT", "Segoe Script", cursive';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  const text = 'TachRac';
  const centerX = LOGICAL_WIDTH / 2;
  const baselineY = 116;

  const grad = ctx.createLinearGradient(centerX - 180, 26, centerX + 180, baselineY);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.52, '#ecfccb');
  grad.addColorStop(1, '#dafa9c');

  ctx.shadowColor = 'rgba(218, 250, 156, 0.38)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = grad;
  ctx.fillText(text, centerX, baselineY);

  // Subtle decorative calligraphic underline flourish
  ctx.shadowBlur = 8;
  ctx.strokeStyle = 'rgba(218, 250, 156, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(centerX - 165, baselineY + 11);
  ctx.bezierCurveTo(
    centerX - 55,
    baselineY + 19,
    centerX + 65,
    baselineY + 5,
    centerX + 170,
    baselineY + 12
  );
  ctx.stroke();

  ctx.restore();

  // Sample opaque pixels along the cursive glyph strokes for spawning rising squares
  const points: SamplePoint[] = [];
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = Math.max(3, Math.round(4 * dpr));
  for (let py = 0; py < canvas.height; py += step) {
    for (let px = 0; px < canvas.width; px += step) {
      const alpha = imgData[(py * canvas.width + px) * 4 + 3];
      if (alpha > 110) {
        points.push({ x: px / dpr, y: py / dpr });
      }
    }
  }

  return { canvas, points };
}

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

      const { canvas: sharpCanvas, points } = buildSharpScriptCanvas(dpr);
      const lowResCanvas = document.createElement('canvas');
      const lowResCtx = lowResCanvas.getContext('2d');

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
            vx: (Math.random() - 0.5) * 0.35,
            vy: -(0.65 + Math.random() * 1.25 + boostUp),
            size: Math.floor(3 + Math.random() * 6),
            alpha: 0.72 + Math.random() * 0.28,
            age: 0,
            maxAge: 950 + Math.random() * 900,
            seed: Math.random() * Math.PI * 2,
            color: SQUARE_COLORS[Math.floor(Math.random() * SQUARE_COLORS.length)],
          });
        }
      };

      // Seed an initial cluster of pixelated squares detaching as reveal starts
      spawnSquare(22, 0.2);

      let prevTime = performance.now();

      const frame = (now: number) => {
        if (cancelled) return;
        if (startTime === null) startTime = now;
        const dt = Math.min(40, now - prevTime);
        prevTime = now;

        const elapsed = now - startTime;
        const linear = clamp(elapsed / REVEAL_DURATION_MS, 0, 1);
        const eased = easeOutCubic(linear);

        // 1. Clear logical space
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 2. Draw pixelated + blurred transition layer
        const blockSize = Math.max(1, Math.round(22 * Math.pow(1 - eased, 1.4)));
        const blurPx = (1 - eased) * 6.5;
        const pixelOpacity = linear < 1 ? clamp(1 - Math.max(0, eased - 0.55) / 0.45, 0.08, 1) : 0;

        if (pixelOpacity > 0.01 && lowResCtx) {
          const lowW = Math.max(18, Math.ceil(LOGICAL_WIDTH / blockSize));
          const lowH = Math.max(8, Math.ceil(LOGICAL_HEIGHT / blockSize));
          if (lowResCanvas.width !== lowW || lowResCanvas.height !== lowH) {
            lowResCanvas.width = lowW;
            lowResCanvas.height = lowH;
          }
          lowResCtx.clearRect(0, 0, lowW, lowH);
          lowResCtx.drawImage(sharpCanvas, 0, 0, lowW, lowH);

          ctx.save();
          ctx.globalAlpha = pixelOpacity * (0.38 + eased * 0.62);
          ctx.imageSmoothingEnabled = false;
          if (blurPx > 0.25 && 'filter' in ctx) {
            ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
          }
          ctx.drawImage(lowResCanvas, 0, 0, canvas.width, canvas.height);
          ctx.restore();
        }

        // 3. Crossfade sharp crisp cursive TachRac into focus
        const sharpAlpha = clamp((eased - 0.34) / 0.66, 0, 1);
        if (sharpAlpha > 0) {
          ctx.save();
          ctx.globalAlpha = sharpAlpha;
          if (eased < 0.96 && 'filter' in ctx) {
            const settleBlur = (1 - sharpAlpha) * 2.5;
            if (settleBlur > 0.15) {
              ctx.filter = `blur(${settleBlur.toFixed(1)}px)`;
            }
          }
          ctx.drawImage(sharpCanvas, 0, 0);
          ctx.restore();
        }

        // 4. Emit rising pixel squares during pixel-to-clear transformation
        if (elapsed < REVEAL_DURATION_MS * 0.95 && now - lastEmit >= 45) {
          lastEmit = now;
          const batch = eased < 0.65 ? 3 : 2;
          spawnSquare(batch, (1 - eased) * 0.35);
        }

        // 5. Update and draw crisp rising small squares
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
          sq.x += (sq.vx + Math.sin(sq.age * 0.005 + sq.seed) * 0.22) * stepScale;
          sq.y += sq.vy * stepScale;

          const lifePct = sq.age / sq.maxAge;
          const fadeIn = clamp(lifePct / 0.15, 0, 1);
          const fadeOut = clamp((1 - lifePct) / 0.45, 0, 1);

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
            document.fonts.load('700 94px "Dancing Script"'),
            new Promise((resolve) => setTimeout(resolve, 450)),
          ]);
        } catch {
          // Proceed with fallback font metrics if Google Fonts is unreachable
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
      <div className="tr-script-frame" onClick={replay} title="Nhấn để phát lại hiệu ứng chữ thảo">
        <canvas
          ref={canvasRef}
          className="tr-script-canvas"
          role="img"
          aria-label="Hiệu ứng chữ thảo TachRac từ pixel mờ hiện rõ với các ô vuông bay lên"
        />
      </div>
      <div className="tr-script-meta">
        <span className="tr-script-caption">
          <span className="tr-live-dot" aria-hidden="true" />
          TachRac · Chữ thảo AI cục bộ
        </span>
        {isSettled ? (
          <button
            type="button"
            className="tr-replay-btn"
            onClick={replay}
            aria-label="Phát lại hiệu ứng chữ thảo TachRac"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Phát lại
          </button>
        ) : null}
      </div>
    </div>
  );
}
