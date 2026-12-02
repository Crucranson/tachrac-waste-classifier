import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, ImageUp, ScanSearch } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { VideoGuidePlayer } from '../components/VideoGuidePlayer';
import { WASTE_GUIDE_LIST } from '../data/wasteGuides';
import { initTasteKit } from '../lib/initTasteKit';

const SCAN_METHODS = [
  {
    id: 'method-upload',
    icon: ImageUp,
    title: 'Cách 1 · Quét qua Tải ảnh',
    points: [
      'Kéo thả ảnh rác (JPG, PNG, WebP) hoặc bấm Chọn ảnh từ thiết bị.',
      'Chưa có sẵn ảnh? Bấm nhanh 1 trong 7 ảnh mẫu để xem AI trả kết quả ngay.',
      'Phù hợp khi kiểm tra ảnh chụp rõ nét từng vật thể tĩnh.',
    ],
  },
  {
    id: 'method-webcam',
    icon: Camera,
    title: 'Cách 2 · Quét trực tiếp Webcam',
    points: [
      'Chuyển sang tab Webcam, nhấn Bật webcam và cấp quyền camera.',
      'Trên điện thoại, bấm Đổi camera (Sau/Trước) để hướng thẳng vào món rác.',
      'AI phân tích khung hình mỗi 250 ms; kết quả & lịch sử được lưu qua Cookie trình duyệt (30 ngày).',
    ],
  },
  {
    id: 'method-tips',
    icon: ScanSearch,
    title: 'Mẹo đặt rác & đọc độ tin cậy',
    points: [
      'Đặt mỗi lần 1 vật thể chiếm khoảng 50–70% khung, cách camera 20–40 cm.',
      'Từ 80% trở lên là nhận diện ổn định; dưới 60% nên tăng sáng hoặc đưa gần hơn.',
      'Xoay mặt có hình dáng đặc trưng hoặc nhãn bao bì về phía camera.',
    ],
  },
];

const GUIDE_METRICS = [
  { label: 'Khoảng cách đặt vật', value: '20-40 cm' },
  { label: 'Chu kỳ quét webcam', value: '250 ms' },
  { label: 'Độ tin cậy ổn định', value: '80%+' },
  { label: 'Dữ liệu gửi máy chủ', value: '0 MB' },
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
                  Hướng dẫn sử dụng TachRac
                </h1>
                <p className="t-body muted tr-page-sub">
                  Xem video minh họa 4 bước phân loại rác bằng webcam hoặc ảnh tải lên với mô hình AI tích hợp sẵn.
                </p>
              </div>
              <div className="btn-row tr-head-actions">
                <a className="btn btn--primary" href="scanner.html">
                  Mở máy quét
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
                <a className="btn btn--secondary" href="./">
                  <ArrowLeft size={16} aria-hidden="true" />
                  Giới thiệu
                </a>
              </div>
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
                Cách quét rác chuẩn trên điện thoại và máy tính.{' '}
                <span className="muted">
                  Chọn đầu vào phù hợp và giữ đúng khoảng cách để AI nhận diện chính xác.
                </span>
              </h2>
            </div>

            <div className="grid">
              {SCAN_METHODS.map((step) => {
                const Icon = step.icon;
                return (
                  <article
                    key={step.id}
                    className="card span-4"
                    data-glow="edge-glow"
                    data-glow-params='{"radius":20,"idle":0.25}'
                    tabIndex={0}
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

            <div className="stats tr-stats-row" data-moment="counter-rolls">
              {GUIDE_METRICS.map((metric) => (
                <div key={metric.label}>
                  <p className="t-label muted">{metric.label}</p>
                  <p className="t-stat">{metric.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className="section tr-bin-section"
          id="bin-guide"
          aria-labelledby="bins-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="bins-h">
                Bảng 7 nhóm phân loại và cách xử lý nhanh.{' '}
                <span className="muted">
                  Đối chiếu 6 nhóm rác cùng lớp Nền / Vật lạ trên Trang quét trước khi bỏ rác.
                </span>
              </h2>
            </div>

            <div className="grid">
              {WASTE_GUIDE_LIST.map((bin) => (
                <article
                  key={bin.categoryId}
                  className="card span-4 tr-bin-card"
                  data-glow="edge-glow"
                  data-glow-params='{"radius":20,"idle":0.25}'
                  tabIndex={0}
                >
                  <div className="tr-bin-card__head">
                    <img
                      className="tr-bin-card__thumb"
                      src={bin.thumb}
                      alt=""
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="tr-bin-card__title">
                      <h3>{bin.labelVi}</h3>
                      <span className="tr-bin-badge">
                        <span
                          className="tr-bin-dot"
                          style={{ backgroundColor: bin.binColor }}
                          aria-hidden="true"
                        />
                        {bin.binName}
                      </span>
                    </div>
                  </div>

                  <ul className="tr-guide-bullets">
                    {bin.instructions.map((line) => (
                      <li key={line}>
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter currentPage="guide" />
    </>
  );
}
