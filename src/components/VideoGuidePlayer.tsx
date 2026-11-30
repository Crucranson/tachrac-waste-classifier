import { useEffect, useRef, useState } from 'react';
import { Film, Pause, Play, RotateCcw, Upload } from 'lucide-react';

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
    title: '1. Mở Trang quét — AI tích hợp sẵn',
    caption: 'Mô hình phân loại 6 nhóm rác của nhóm đã nạp sẵn trên trình duyệt, không cần cài đặt hay chọn model.',
  },
  {
    id: 1,
    startSec: 6,
    endSec: 12,
    title: '2. Chọn Tải ảnh hoặc bật Webcam',
    caption: 'Kéo thả ảnh rác từ thiết bị, chọn mẫu thử nhanh hoặc bật Webcam quét trực tiếp mỗi 250 ms.',
  },
  {
    id: 2,
    startSec: 12,
    endSec: 18,
    title: '3. Giữ vật thể cách camera 20–40 cm',
    caption: 'Đặt từng món rác giữa khung 224×224 px dưới ánh sáng đều để AI nhận diện chính xác.',
  },
  {
    id: 3,
    startSec: 18,
    endSec: 24,
    title: '4. Đọc tỉ lệ % & bỏ đúng thùng rác',
    caption: 'Mức ≥ 80% là nhận diện ổn định; hệ thống tự khớp sang 6 màu thùng và lưu lịch sử cục bộ.',
  },
];

const TOTAL_DURATION_SEC = 24;
const W = 720;
const H = 405;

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

function renderVideoFrame(ctx: CanvasRenderingContext2D, timeSec: number) {
  const chapterIndex = Math.min(3, Math.floor(timeSec / 6));
  const localT = (timeSec % 6) / 6;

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
  ctx.fillText(`${formatTime(timeSec)} / ${formatTime(TOTAL_DURATION_SEC)}`, W - 28, 42);
  ctx.textAlign = 'left';

  if (chapterIndex === 0) {
    // Scene 1: Preloaded 6-class AI model ready locally
    const classes = [
      { label: 'Nhựa tái chế', bin: 'Thùng xanh dương', color: '#3b82f6' },
      { label: 'Giấy & Carton', bin: 'Thùng vàng nhạt', color: '#eab308' },
      { label: 'Rác hữu cơ', bin: 'Thùng xanh lá', color: '#22c55e' },
    ];
    classes.forEach((cls, i) => {
      const y = 84 + i * 74;
      const enter = Math.min(1, Math.max(0, (localT * 3 - i * 0.35) * 1.4));
      ctx.save();
      ctx.globalAlpha = 0.65 + enter * 0.35;
      ctx.fillStyle = '#181c19';
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      drawRoundedRect(ctx, 36, y, 320, 58, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cls.color;
      ctx.beginPath();
      ctx.arc(58, y + 29, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 15px Manrope, sans-serif';
      ctx.fillText(cls.label, 76, y + 26);
      ctx.fillStyle = '#b4bbb6';
      ctx.font = '400 12px "JetBrains Mono", monospace';
      ctx.fillText(`${cls.bin} · Tích hợp sẵn`, 76, y + 44);
      ctx.restore();
    });

    const pulse = 0.5 + 0.5 * Math.sin(localT * Math.PI * 3);
    ctx.fillStyle = '#181c19';
    ctx.strokeStyle = `rgba(218, 250, 156, ${0.35 + pulse * 0.5})`;
    drawRoundedRect(ctx, 396, 102, 288, 184, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dafa9c';
    ctx.font = '600 15px Manrope, sans-serif';
    ctx.fillText('Mô hình AI tích hợp sẵn', 420, 138);
    ['Sẵn sàng 6 nhóm rác chuẩn', 'Chạy 100% cục bộ · 0 MB gửi đi'].forEach((opt, idx) => {
      ctx.fillStyle = idx === 0 ? '#232b24' : '#141816';
      drawRoundedRect(ctx, 420, 160 + idx * 48, 240, 38, 8);
      ctx.fill();
      ctx.fillStyle = '#e5eae6';
      ctx.font = '500 13px Manrope, sans-serif';
      ctx.fillText(opt, 434, 184 + idx * 48);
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

    // Dashed reticle
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(218, 250, 156, 0.55)';
    drawRoundedRect(ctx, 84, 106, 284, 192, 8);
    ctx.stroke();
    ctx.restore();

    // Stylized PET bottle silhouette in center
    ctx.fillStyle = 'rgba(59, 130, 246, 0.28)';
    ctx.strokeStyle = '#60a5fa';
    drawRoundedRect(ctx, 198, 146, 56, 118, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#93c5fd';
    drawRoundedRect(ctx, 214, 130, 24, 18, 4);
    ctx.fill();

    // Sweeping laser beam
    const beamY = 112 + (0.5 - 0.5 * Math.cos(localT * Math.PI * 4)) * 180;
    ctx.fillStyle = '#dafa9c';
    ctx.fillRect(92, beamY, 268, 2.5);

    // Distance & lighting checklist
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

    // Bottom 6 bin color chips
    const bins = [
      { label: 'Nhựa · Xanh dương', color: '#3b82f6' },
      { label: 'Giấy · Vàng nhạt', color: '#eab308' },
      { label: 'Thủy tinh · Ngọc', color: '#14b8a6' },
      { label: 'Kim loại · Xám', color: '#94a3b8' },
      { label: 'Hữu cơ · Xanh lá', color: '#22c55e' },
      { label: 'Nguy hại · Đỏ', color: '#ef4444' },
    ];
    bins.forEach((bin, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = 48 + col * 212;
      const by = 258 + row * 40;
      ctx.fillStyle = '#181c19';
      ctx.strokeStyle = i === 0 ? '#3b82f6' : 'rgba(255,255,255,0.12)';
      drawRoundedRect(ctx, bx, by, 198, 30, 15);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bin.color;
      ctx.beginPath();
      ctx.arc(bx + 16, by + 15, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e5eae6';
      ctx.font = '500 12px Manrope, sans-serif';
      ctx.fillText(bin.label, bx + 28, by + 19);
    });
  }

  // Bottom subtitle strip inside video
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '500 14px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(CHAPTERS[chapterIndex].caption, W / 2, H - 18);
  ctx.textAlign = 'left';
}

export function VideoGuidePlayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);

  const activeChapterIndex = Math.min(3, Math.floor(currentTime / 6));

  useEffect(() => {
    return () => {
      if (customVideoUrl) URL.revokeObjectURL(customVideoUrl);
    };
  }, [customVideoUrl]);

  useEffect(() => {
    if (customVideoUrl) return;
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
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastNow) / 1000;
      lastNow = now;
      setCurrentTime((prev) => {
        const next = prev + dt * speed;
        return next >= TOTAL_DURATION_SEC ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [customVideoUrl, isPlaying, speed]);

  useEffect(() => {
    if (customVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderVideoFrame(ctx, currentTime);
  }, [currentTime, customVideoUrl]);

  const handleSelectCustomVideo = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setIsPlaying(false);
  };

  return (
    <div className="grid grid--top tr-video-guide">
      <div className="span-7 tr-video-stage">
        <div className="tr-video-player-frame">
          {customVideoUrl ? (
            <video src={customVideoUrl} controls playsInline className="tr-native-video" />
          ) : (
            <canvas
              ref={canvasRef}
              className="tr-video-canvas"
              aria-label="Video hướng dẫn sử dụng TachRac và Teachable Machine theo từng bước"
            />
          )}
        </div>

        {!customVideoUrl ? (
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
                Lại
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
              >
                {speed}x
              </button>
              <label htmlFor="custom-guide-video" className="btn btn--secondary btn--sm">
                <Upload size={14} aria-hidden="true" />
                Mở video của bạn
              </label>
              <input
                id="custom-guide-video"
                type="file"
                accept="video/*"
                className="tr-file-input"
                onChange={(e) => handleSelectCustomVideo(e.target.files?.[0])}
              />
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
                onChange={(e) => setCurrentTime(Number(e.target.value))}
              />
              <span className="mono t-label muted">{formatTime(TOTAL_DURATION_SEC)}</span>
            </div>
          </div>
        ) : (
          <div className="tr-video-upload-row">
            <label htmlFor="custom-guide-video-replace" className="btn btn--secondary btn--sm">
              <Upload size={14} aria-hidden="true" />
              Đổi video khác
            </label>
            <input
              id="custom-guide-video-replace"
              type="file"
              accept="video/*"
              className="tr-file-input"
              onChange={(e) => handleSelectCustomVideo(e.target.files?.[0])}
            />
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => {
                setCustomVideoUrl(null);
                setCurrentTime(0);
                setIsPlaying(true);
              }}
            >
              <Film size={14} aria-hidden="true" />
              Quay lại video mẫu
            </button>
          </div>
        )}
      </div>

      <div className="span-5 tr-chapters">
        <p className="t-label muted">Các chương trong video hướng dẫn</p>
        <div className="tr-chapter-list" role="list">
          {CHAPTERS.map((ch) => {
            const active = !customVideoUrl && ch.id === activeChapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                className={`tr-chapter-btn ${active ? 'is-active' : ''}`}
                onClick={() => {
                  setCustomVideoUrl(null);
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
