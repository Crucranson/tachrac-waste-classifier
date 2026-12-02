import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface Chapter {
  id: number;
  startSec: number;
  endSec: number;
  title: string;
  caption: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: 0,
    startSec: 0,
    endSec: 6,
    title: '1. Mở Trang quét (AI tích hợp sẵn)',
    caption: 'Mô hình 7 nhóm (6 loại rác + Nền / Vật lạ) đã tích hợp sẵn trên trình duyệt.',
  },
  {
    id: 1,
    startSec: 6,
    endSec: 12,
    title: '2. Chọn Tải ảnh hoặc bật Webcam',
    caption: 'Kéo thả ảnh rác, bấm mẫu thử nhanh hoặc bật Webcam quét mỗi 250 ms.',
  },
  {
    id: 2,
    startSec: 12,
    endSec: 18,
    title: '3. Giữ vật thể cách camera 20–40 cm',
    caption: 'Đặt 1 món rác giữa khung 224×224 px dưới ánh sáng đều, tránh ngược sáng.',
  },
  {
    id: 3,
    startSec: 18,
    endSec: 24,
    title: '4. Đọc tỉ lệ % & bỏ đúng thùng rác',
    caption: 'Từ 80% trở lên là ổn định; đối chiếu màu thùng và tự lưu lịch sử qua Cookie.',
  },
];

const TOTAL_DURATION_SEC = 24;
const W = 720;
const H = 405;

export function clampVideoTime(timeSec: number): number {
  if (!Number.isFinite(timeSec)) return 0;
  return Math.min(TOTAL_DURATION_SEC, Math.max(0, timeSec));
}

export function getChapterIndex(timeSec: number): number {
  const safeTime = clampVideoTime(timeSec);
  return Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(safeTime / 6)));
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function renderVideoFrame(ctx: CanvasRenderingContext2D, timeSec: number) {
  const safeTime = clampVideoTime(timeSec);
  const chapterIndex = getChapterIndex(safeTime);
  const localT = (safeTime % 6) / 6;

  // Background stage
  ctx.fillStyle = '#0d100e';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient grid
  ctx.strokeStyle = 'rgba(218, 250, 156, 0.05)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 36) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 36) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Top chapter HUD
  ctx.fillStyle = 'rgba(218, 250, 156, 0.12)';
  drawRoundedRect(ctx, 28, 24, 210, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#dafa9c';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(`CHƯƠNG 0${chapterIndex + 1} / 04`, 44, 42);

  ctx.fillStyle = '#8f9690';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${formatTime(safeTime)} / ${formatTime(TOTAL_DURATION_SEC)}`, W - 28, 42);
  ctx.textAlign = 'left';

  if (chapterIndex === 0) {
    // Scene 1: Animated grid of all 7 preloaded classes (6 waste + Nền / Vật lạ) + status card
    const classes = [
      { label: 'Nhựa tái chế', bin: 'Xanh dương', color: '#3b82f6' },
      { label: 'Giấy & Carton', bin: 'Vàng nhạt', color: '#eab308' },
      { label: 'Thủy tinh', bin: 'Xanh ngọc', color: '#14b8a6' },
      { label: 'Kim loại / Lon', bin: 'Xám bạc', color: '#94a3b8' },
      { label: 'Rác hữu cơ', bin: 'Xanh lá', color: '#22c55e' },
      { label: 'Pin', bin: 'Điểm thu gom · Đỏ', color: '#ef4444' },
      { label: 'Nền / Vật lạ', bin: 'Không phân loại · Xám', color: '#71717a' },
    ];
    classes.forEach((cls, i) => {
      const isFullRow = i === 6;
      const col = isFullRow ? 0 : i % 2;
      const row = isFullRow ? 3 : Math.floor(i / 2);
      const x = 32 + col * 184;
      const y = 70 + row * 68;
      const cardW = isFullRow ? 356 : 172;
      const enter = Math.min(1, Math.max(0, (localT * 4 - i * 0.22) * 1.4));
      ctx.save();
      ctx.globalAlpha = 0.62 + enter * 0.38;
      ctx.fillStyle = '#181c19';
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      drawRoundedRect(ctx, x, y, cardW, 56, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cls.color;
      ctx.beginPath();
      ctx.arc(x + 18, y + 21, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 13px Manrope, sans-serif';
      ctx.fillText(cls.label, x + 31, y + 25);
      ctx.fillStyle = '#b4bbb6';
      ctx.font = '400 11px "JetBrains Mono", monospace';
      ctx.fillText(cls.bin, x + 31, y + 43);
      ctx.restore();
    });

    const pulse = 0.5 + 0.5 * Math.sin(localT * Math.PI * 3);
    ctx.fillStyle = '#181c19';
    ctx.strokeStyle = `rgba(218, 250, 156, ${0.35 + pulse * 0.5})`;
    drawRoundedRect(ctx, 412, 86, 276, 224, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dafa9c';
    ctx.font = '600 15px Manrope, sans-serif';
    ctx.fillText('Mô hình AI tích hợp sẵn', 434, 122);
    ['7 nhóm (6 rác + Nền / Vật lạ)', 'WebGL cục bộ · 0 MB tải lên'].forEach((opt, idx) => {
      ctx.fillStyle = idx === 0 ? '#232b24' : '#141816';
      drawRoundedRect(ctx, 434, 148 + idx * 54, 232, 42, 8);
      ctx.fill();
      ctx.fillStyle = '#e5eae6';
      ctx.font = '500 12.5px Manrope, sans-serif';
      ctx.fillText(opt, 446, 174 + idx * 54);
    });
  } else if (chapterIndex === 1) {
    // Scene 2: Choose Image Upload (dropzone + sample chips) or Live Webcam (250 ms)
    ctx.fillStyle = '#181c19';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    drawRoundedRect(ctx, 48, 88, W - 96, 238, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16px Manrope, sans-serif';
    ctx.fillText('TachRac · Chọn cách nhập ảnh trên Trang quét', 76, 128);

    const modes = [
      { title: 'Tab Tải ảnh', sub: 'Kéo thả ảnh hoặc bấm ảnh mẫu' },
      { title: 'Tab Webcam', sub: 'Quét trực tiếp mỗi 250 ms' },
      { title: 'Đổi camera', sub: 'Chuyển camera Trước / Sau' },
    ];
    modes.forEach((mode, idx) => {
      const active = Math.floor(localT * 3) % 3 === idx;
      const x = 76 + idx * 195;
      ctx.fillStyle = active ? 'rgba(218, 250, 156, 0.14)' : '#121513';
      ctx.strokeStyle = active ? '#dafa9c' : 'rgba(255,255,255,0.14)';
      drawRoundedRect(ctx, x, 158, 178, 72, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = active ? '#dafa9c' : '#ffffff';
      ctx.font = '600 13px Manrope, sans-serif';
      ctx.fillText(mode.title, x + 16, 186);

      ctx.fillStyle = '#9ea5a0';
      ctx.font = '400 11px Manrope, sans-serif';
      ctx.fillText(mode.sub, x + 16, 208);
    });

    const pct = Math.min(100, Math.round(localT * 125));
    ctx.fillStyle = '#111312';
    drawRoundedRect(ctx, 76, 256, W - 152, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#dafa9c';
    drawRoundedRect(ctx, 76, 256, ((W - 152) * pct) / 100, 12, 6);
    ctx.fill();

    ctx.fillStyle = '#c5ccc7';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(
      pct >= 100
        ? 'Trình duyệt phân tích cục bộ (224×224 px)'
        : `Đang khởi tạo WebGL cục bộ... ${pct}%`,
      76,
      296
    );
  } else if (chapterIndex === 2) {
    // Scene 3: 224x224 webcam reticle + live sweep beam + distance 20-40 cm
    ctx.fillStyle = '#121613';
    ctx.strokeStyle = 'rgba(218, 250, 156, 0.45)';
    drawRoundedRect(ctx, 56, 84, 340, 236, 12);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(218, 250, 156, 0.55)';
    drawRoundedRect(ctx, 84, 106, 284, 192, 8);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(59, 130, 246, 0.28)';
    ctx.strokeStyle = '#60a5fa';
    drawRoundedRect(ctx, 198, 146, 56, 118, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#93c5fd';
    drawRoundedRect(ctx, 214, 130, 24, 18, 4);
    ctx.fill();

    const beamY = 112 + (0.5 - 0.5 * Math.cos(localT * Math.PI * 4)) * 180;
    ctx.fillStyle = '#dafa9c';
    ctx.fillRect(92, beamY, 268, 2.5);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16px Manrope, sans-serif';
    ctx.fillText('Mẹo đặt vật thể chuẩn', 428, 124);
    const tips = [
      '✓ Khoảng cách: 20 – 40 cm',
      '✓ Mỗi lần chỉ 1 vật thể',
      '✓ Ánh sáng đều, tránh ngược sáng',
      '✓ Đưa mặt có nhãn về camera',
    ];
    tips.forEach((tip, i) => {
      ctx.fillStyle = '#dafa9c';
      ctx.font = '400 14px Manrope, sans-serif';
      ctx.fillText(tip, 428, 166 + i * 38);
    });
  } else {
    // Scene 4: Confidence read & 6 color bins
    const bars = [
      { name: 'Chai nhựa PET', pct: 94, color: '#3b82f6' },
      { name: 'Vỏ lon nhôm', pct: 4, color: '#64748b' },
      { name: 'Rác hữu cơ', pct: 2, color: '#22c55e' },
    ];
    const animScale = Math.min(1, localT * 1.8);

    ctx.fillStyle = '#181c19';
    ctx.strokeStyle = 'rgba(218, 250, 156, 0.45)';
    drawRoundedRect(ctx, 48, 86, W - 96, 152, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dafa9c';
    ctx.font = '600 18px Manrope, sans-serif';
    ctx.fillText('Kết quả: Chai nhựa PET — 94%', 72, 120);

    bars.forEach((b, i) => {
      const y = 142 + i * 28;
      ctx.fillStyle = '#d1d5db';
      ctx.font = '500 13px Manrope, sans-serif';
      ctx.fillText(b.name, 72, y + 12);

      ctx.fillStyle = '#0f1210';
      drawRoundedRect(ctx, 210, y + 2, 340, 10, 5);
      ctx.fill();

      ctx.fillStyle = b.color;
      drawRoundedRect(ctx, 210, y + 2, Math.max(8, (340 * b.pct * animScale) / 100), 10, 5);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(b.pct * animScale)}%`, 566, y + 12);
    });

    const bins = [
      { label: 'Nhựa · Xanh dương', color: '#3b82f6' },
      { label: 'Giấy · Vàng nhạt', color: '#eab308' },
      { label: 'Thủy tinh · Ngọc', color: '#14b8a6' },
      { label: 'Kim loại · Xám', color: '#94a3b8' },
      { label: 'Hữu cơ · Xanh lá', color: '#22c55e' },
      { label: 'Pin · Đỏ', color: '#ef4444' },
      { label: 'Nền / Vật lạ · Xám', color: '#71717a' },
    ];
    bins.forEach((bin, i) => {
      const isSecondRow = i >= 4;
      const col = isSecondRow ? i - 4 : i;
      const pillW = 150;
      const gap = 8;
      const bx = isSecondRow ? 127 + col * (pillW + gap) : 48 + col * (pillW + gap);
      const by = isSecondRow ? 296 : 256;
      ctx.fillStyle = '#181c19';
      ctx.strokeStyle = i === 0 ? '#3b82f6' : 'rgba(255,255,255,0.12)';
      drawRoundedRect(ctx, bx, by, pillW, 30, 15);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bin.color;
      ctx.beginPath();
      ctx.arc(bx + 14, by + 15, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e5eae6';
      ctx.font = '500 11.5px Manrope, sans-serif';
      ctx.fillText(bin.label, bx + 25, by + 19);
    });
  }

  // Bottom subtitle strip inside video
  const caption = (CHAPTERS[chapterIndex] ?? CHAPTERS[0]).caption;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '500 14px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(caption, W / 2, H - 18);
  ctx.textAlign = 'left';
}

export function VideoGuidePlayer() {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const builtinVideoUrl = metaEnv?.VITE_GUIDE_VIDEO_URL?.trim() || '';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);

  const activeChapterIndex = getChapterIndex(currentTime);

  useEffect(() => {
    if (builtinVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isHeadless = /HeadlessChrome/.test(navigator.userAgent);

    renderVideoFrame(ctx, currentTime);

    if (!isPlaying || reducedMotion || isHeadless) {
      return;
    }

    let rafId = 0;
    let lastNow: number | null = null;

    const tick = (now: number) => {
      if (lastNow === null) {
        lastNow = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      setCurrentTime((prev) => {
        const safePrev = clampVideoTime(prev);
        const next = safePrev + dt * speed;
        return next >= TOTAL_DURATION_SEC ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [builtinVideoUrl, isPlaying, speed]);

  useEffect(() => {
    if (builtinVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderVideoFrame(ctx, currentTime);
  }, [currentTime, builtinVideoUrl]);

  return (
    <div className="grid grid--top tr-video-guide">
      <div className="span-7 tr-video-stage">
        <div className="tr-video-player-frame">
          {builtinVideoUrl ? (
            <video src={builtinVideoUrl} controls playsInline className="tr-native-video" />
          ) : (
            <canvas
              ref={canvasRef}
              className="tr-video-canvas"
              aria-label="Video minh họa 4 bước sử dụng máy quét rác TachRac"
            />
          )}
        </div>

        {!builtinVideoUrl ? (
          <div className="tr-video-controls">
            <div className="btn-row">
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => setIsPlaying((p) => !p)}
              >
                {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                {isPlaying ? 'Tạm dừng' : 'Phát'}
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  setCurrentTime(0);
                  setIsPlaying(true);
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Phát lại
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
              >
                {speed}x
              </button>
            </div>

            <div className="tr-scrubber-row">
              <span className="mono t-label muted">{formatTime(currentTime)}</span>
              <input
                type="range"
                className="tr-scrubber"
                min={0}
                max={TOTAL_DURATION_SEC}
                step={0.1}
                value={currentTime}
                aria-label="Tua tiến độ video hướng dẫn"
                onChange={(e) => setCurrentTime(clampVideoTime(Number(e.target.value)))}
              />
              <span className="mono t-label muted">{formatTime(TOTAL_DURATION_SEC)}</span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="span-5 tr-chapters">
        <p className="t-label muted">Các chương trong video hướng dẫn</p>
        <div className="tr-chapter-list" role="list">
          {CHAPTERS.map((ch) => {
            const active = !builtinVideoUrl && ch.id === activeChapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                className={`tr-chapter-btn ${active ? 'is-active' : ''}`}
                onClick={() => {
                  setCurrentTime(ch.startSec + 0.05);
                  setIsPlaying(true);
                }}
              >
                <span className="mono tr-chapter-time">{formatTime(ch.startSec)}</span>
                <span className="tr-chapter-text">
                  <strong>{ch.title}</strong>
                  <span>{ch.caption}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
