import { useEffect } from 'react';
import { ArrowRight, Camera, CheckCircle2, FolderUp, Sparkles } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { VideoGuidePlayer } from '../components/VideoGuidePlayer';
import { WASTE_GUIDE_LIST } from '../data/wasteGuides';
import { initTasteKit } from '../lib/initTasteKit';

const DETAIL_STEPS = [
  {
    id: 'tm-train',
    icon: Sparkles,
    title: 'Bước 1 · Huấn luyện trên Teachable Machine',
    points: [
      'Mở teachablemachine.withgoogle.com → chọn Image Project (Standard image model).',
      'Tạo từng lớp rác (VD: Nhựa tái chế, Giấy & Carton, Rác hữu cơ, Kim loại, Pin & Nguy hại).',
      'Chụp 30–50 ảnh mỗi lớp ở nhiều góc xoay khác nhau trên nền sạch, đủ sáng.',
    ],
  },
  {
    id: 'tm-export',
    icon: FolderUp,
    title: 'Bước 2 · Xuất model & nạp vào TachRac',
    points: [
      'Nhấn Train Model → Export Model → chọn tab TensorFlow.js.',
      'Chọn Upload my model để lấy link chia sẻ hoặc Download my model để tải 3 tệp.',
      'Dán link vào tab Link TM hoặc kéo thả cả 3 tệp (model.json, metadata.json, weights.bin) vào Trang quét.',
    ],
  },
  {
    id: 'tm-scan',
    icon: Camera,
    title: 'Bước 3 · Quét vật thể & đọc kết quả chuẩn',
    points: [
      'Đưa 1 món rác vào giữa khung hình, giữ cách webcam khoảng 20–40 cm.',
      'Tránh ngược sáng cửa sổ; xoay nhẹ mặt có chữ/logo về camera nếu AI báo dưới 60%.',
      'Xem nhóm thùng gợi ý và bấm Lưu kết quả để theo dõi thống kê ngay trên trình duyệt.',
    ],
  },
];

export default function GuidePage() {
  useEffect(() => {
    initTasteKit();
  }, []);

  return (
    <>
      <SiteHeader currentPage="guide" />

      <main id="top">
        <section
          className="section tr-guide-hero"
          id="video-walkthrough"
          data-enter
          aria-labelledby="guide-title"
        >
          <div className="wrap">
            <div className="section-head section-head--split tr-page-head">
              <div>
                <h1 id="guide-title" className="t-h2">
                  Hướng dẫn chi tiết sử dụng TachRac
                </h1>
                <p className="t-body muted tr-page-sub">
                  Xem video minh họa từng bước tạo model Teachable Machine, nạp vào trình duyệt và quét phân loại chuẩn.
                </p>
              </div>
              <a className="btn btn--primary" href="scanner.html">
                Mở máy quét ngay
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>

            <VideoGuidePlayer />
          </div>
        </section>

        <section
          className="section ground-surface"
          id="detailed-steps"
          aria-labelledby="steps-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="steps-h">
                Quy trình 3 bước từ ảnh mẫu đến phân loại.{' '}
                <span className="muted">Áp dụng cho cả Webcam trực tiếp và Ảnh tải lên.</span>
              </h2>
            </div>

            <div className="grid">
              {DETAIL_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <article
                    key={step.id}
                    className="card span-4"
                    data-glow="edge-glow"
                    data-glow-params='{"radius":20,"idle":0.25}'
                  >
                    <Icon size={20} className="tr-card-icon" aria-hidden="true" />
                    <h3>{step.title}</h3>
                    <ul className="tr-guide-bullets">
                      {step.points.map((pt) => (
                        <li key={pt}>
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            <div className="tr-bin-legend" aria-label="6 màu thùng rác">
              {WASTE_GUIDE_LIST.map((bin) => (
                <span key={bin.categoryId} className="tr-label-chip">
                  <img
                    className="tr-chip-thumb"
                    src={bin.thumb}
                    alt=""
                    width={20}
                    height={20}
                    loading="lazy"
                    decoding="async"
                  />
                  <span
                    className="tr-bin-dot"
                    style={{ backgroundColor: bin.binColor }}
                    aria-hidden="true"
                  />
                  {bin.labelVi} → {bin.binName}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter currentPage="guide" />
    </>
  );
}
