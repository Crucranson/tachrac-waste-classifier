import { useEffect } from 'react';
import { ArrowRight, Camera, CheckCircle2, ScanSearch } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { VideoGuidePlayer } from '../components/VideoGuidePlayer';
import { WASTE_GUIDE_LIST } from '../data/wasteGuides';
import { initTasteKit } from '../lib/initTasteKit';

const DETAIL_STEPS = [
  {
    id: 'step-input',
    icon: Camera,
    title: 'Bước 1 · Chọn chế độ Tải ảnh hoặc Webcam',
    points: [
      'Mở Trang quét — mô hình AI của nhóm đã được tích hợp sẵn, sẵn sàng nhận diện ngay.',
      'Chọn tab Tải ảnh để kéo thả ảnh rác hoặc bấm nhanh ảnh mẫu minh họa có sẵn.',
      'Hoặc chọn tab Webcam → Bật webcam và đổi camera Trước/Sau trực tiếp trên điện thoại.',
    ],
  },
  {
    id: 'step-scan',
    icon: ScanSearch,
    title: 'Bước 2 · Đặt vật thể cách camera 20–40 cm',
    points: [
      'Đặt 1 món rác vào giữa khung hình sao cho vật thể chiếm khoảng 50–70% khung 224×224 px.',
      'Chiếu sáng đều, tránh ngược sáng cửa sổ; xoay mặt có chữ hoặc nhãn về phía camera.',
      'Nếu AI báo độ tin cậy dưới 60%, hãy đưa gần hơn một chút và giữ ổn định ~1 giây.',
    ],
  },
  {
    id: 'step-bin',
    icon: CheckCircle2,
    title: 'Bước 3 · Đọc kết quả & bỏ đúng màu thùng',
    points: [
      'Xem nhãn dự đoán hàng đầu kèm tỉ lệ % tin cậy và hướng dẫn sơ chế nhanh.',
      'Đối chiếu màu thùng gợi ý: Xanh dương (Nhựa), Vàng nhạt (Giấy), Ngọc (Thủy tinh), Xám (Kim loại), Xanh lá (Hữu cơ), Đỏ (Nguy hại).',
      'Bấm Lưu kết quả để theo dõi lịch sử phân loại ngay trên trình duyệt của bạn.',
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
                  Mô hình AI đã được nhóm tích hợp sẵn trên trình duyệt — xem video minh họa cách chọn chế độ quét, giữ khoảng cách 20–40 cm và đọc gợi ý thùng rác.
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
                Quy trình 3 bước phân loại rác trên TachRac.{' '}
                <span className="muted">Mô hình AI tích hợp sẵn — mở web là quét ngay, không cần nạp tệp.</span>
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
