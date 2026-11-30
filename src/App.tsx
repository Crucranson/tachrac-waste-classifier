import { useCallback, useEffect, useState } from 'react';
import { Camera, Image as ImageIcon, Link2, Upload, Sparkles } from 'lucide-react';
import type { ModelMode, PredictionItem, ScanRecord } from './types/waste';
import { resolveWasteGuide, WASTE_GUIDE_LIST } from './data/wasteGuides';
import {
  createDemoModel,
  disposeModel,
  loadModelFromFiles,
  loadModelFromUrl,
  type LoadedModel,
} from './services/tmModel';
import { appendHistory, clearHistory, loadHistory } from './services/historyStorage';
import { ModelSelector } from './components/ModelSelector';
import { CameraScanner } from './components/CameraScanner';
import { ImageUploader } from './components/ImageUploader';
import { ResultPanel } from './components/ResultPanel';
import { ScanHistory } from './components/ScanHistory';
import { initTasteKit } from './lib/initTasteKit';

export default function App() {
  const [activeMode, setActiveMode] = useState<ModelMode>('demo');
  const [loadedModel, setLoadedModel] = useState<LoadedModel>(() => createDemoModel());
  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);

  const [scanTab, setScanTab] = useState<'camera' | 'image'>('image');
  const [predictions, setPredictions] = useState<PredictionItem[]>([]);
  const [lastSource, setLastSource] = useState<'camera' | 'image'>('image');
  const [history, setHistory] = useState<ScanRecord[]>(() => loadHistory());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    initTasteKit();
  }, []);

  useEffect(() => {
    return () => {
      disposeModel(loadedModel);
    };
  }, [loadedModel]);

  const handleLoadUrl = useCallback(async (url: string): Promise<boolean> => {
    setModelLoading(true);
    setModelError(null);
    try {
      const next = await loadModelFromUrl(url);
      setLoadedModel(next);
      setActiveMode('url');
      setPredictions([]);
      return true;
    } catch (err) {
      setModelError(err instanceof Error ? err.message : 'Không thể tải model từ liên kết.');
      return false;
    } finally {
      setModelLoading(false);
    }
  }, []);

  const handleLoadFiles = useCallback(async (files: File[]): Promise<boolean> => {
    setModelLoading(true);
    setModelError(null);
    try {
      const next = await loadModelFromFiles(files);
      setLoadedModel(next);
      setActiveMode('files');
      setPredictions([]);
      return true;
    } catch (err) {
      setModelError(err instanceof Error ? err.message : 'Không thể đọc tệp model.');
      return false;
    } finally {
      setModelLoading(false);
    }
  }, []);

  const handleUseDemo = useCallback(() => {
    setModelError(null);
    setLoadedModel(createDemoModel());
    setActiveMode('demo');
    setPredictions([]);
  }, []);

  const handlePredictions = useCallback(
    (items: PredictionItem[], source: 'camera' | 'image') => {
      setPredictions(items);
      setLastSource(source);
      setSavedNotice(null);
    },
    []
  );

  const savePredictionRecord = useCallback(
    (items: PredictionItem[], source: 'camera' | 'image') => {
      if (items.length === 0) return;
      const top = items[0];
      const guide = resolveWasteGuide(top.className);
      const record: ScanRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        className: top.className,
        categoryId: guide.categoryId,
        probability: top.probability,
        source,
      };
      setHistory(appendHistory(record));
      setSavedNotice('Đã lưu vào lịch sử');
    },
    []
  );

  const handleClearHistory = useCallback(() => {
    clearHistory();
    setHistory([]);
  }, []);

  return (
    <>
      <header className="nav">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">
            Bỏ qua đến nội dung
          </a>
          <a className="nav__logo" href="#top">
            TachRac
          </a>
          <nav className="nav__links" aria-label="Điều hướng chính">
            <div className="nav__item">
              <a className="nav__link" href="#scanner">
                Máy quét{' '}
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path
                    d="M3 4.5l3 3 3-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-3">
                    <p className="t-label">Nguồn model</p>
                    <a href="#scanner">
                      Dán link Teachable Machine
                      <span>Tải model.json và metadata.json</span>
                    </a>
                    <a href="#scanner">
                      Tải 3 tệp từ máy
                      <span>Chạy offline với weights.bin</span>
                    </a>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">Đầu vào phân loại</p>
                    <a href="#scanner">
                      Quét webcam trực tiếp
                      <span>Hỗ trợ camera trước và sau</span>
                    </a>
                    <a href="#scanner">
                      Phân loại ảnh tĩnh
                      <span>Kéo thả hoặc chọn ảnh rác</span>
                    </a>
                  </div>
                  <a className="menu-card span-3 start-10" href="#guide">
                    <div className="panel" style={{ padding: '16px', display: 'grid', alignContent: 'center' }}>
                      <p className="t-label muted">6 nhóm rác chuẩn</p>
                      <p className="t-card" style={{ marginTop: '6px' }}>
                        Nhựa, giấy, thủy tinh, kim loại, hữu cơ và nguy hại
                      </p>
                    </div>
                    <span className="t-card">Quy chuẩn phân loại</span>
                    <span className="t-small muted">Khớp tự động nhãn Việt và Anh</span>
                  </a>
                </div>
              </div>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#how-it-works">
                Cách gắn model
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#guide">
                Thùng rác
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#faq">
                Hỏi đáp
              </a>
            </div>
          </nav>
          <div className="nav__actions">
            <a className="btn btn--primary" href="#scanner">
              Mở máy quét
            </a>
          </div>
          <button
            className="nav__toggle"
            type="button"
            aria-expanded="false"
            aria-label="Mở menu"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero hero--collage" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="hero__text span-5">
                <h1 id="hero-h">Phân loại rác bằng AI ngay trên trình duyệt</h1>
                <p className="hero__lead">
                  Gắn liên kết Teachable Machine hoặc tải lên 3 tệp model để quét rác qua webcam và ảnh tĩnh bằng TensorFlow.js, với 0 tệp gửi lên máy chủ.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="#scanner">
                    Mở máy quét
                  </a>
                  <a className="btn btn--secondary" href="#how-it-works">
                    Xem cách gắn model
                  </a>
                </div>
                <p className="hero__proof">
                  Hoạt động ngay với Chế độ Demo khi bạn chưa huấn luyện model riêng.
                </p>
              </div>

              <div
                className="hero__art span-6 start-7"
                role="img"
                aria-label="Giao diện phân loại rác TachRac hiển thị độ tin cậy và màu thùng rác"
              >
                <div className="ly-piece ly-piece--main tr-win" aria-hidden="true">
                  <div className="tr-win__bar">
                    <span className="tr-win__dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>TachRac · TensorFlow.js (224 × 224 px)</span>
                  </div>
                  <div className="tr-win__body">
                    <div className="tr-win__side">
                      <span className="is-on">
                        <i />
                        Máy quét
                      </span>
                      <span>
                        <i />
                        Link model
                      </span>
                      <span>
                        <i />
                        Tải 3 tệp
                      </span>
                      <span>
                        <i />
                        Lịch sử
                      </span>
                      <span className="tr-win__side-label">Thùng rác</span>
                      <span>
                        <i />
                        Tái chế
                      </span>
                      <span>
                        <i />
                        Hữu cơ
                      </span>
                    </div>
                    <div className="tr-win__main">
                      <div className="tr-win__head">
                        <p className="tr-win__head-title">Luồng nhận diện</p>
                        <span className="tr-win__pill">WebGL cục bộ</span>
                      </div>
                      <div className="tr-win__rows">
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#3b82f6' }} />
                          <div>
                            <b>Chai nhựa PET</b>
                            <small>Thùng tái chế · Xanh dương</small>
                          </div>
                          <span className="tr-win__num">94%</span>
                          <span className="tr-win__chip">Độ tin cậy cao</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#22c55e' }} />
                          <div>
                            <b>Vỏ trái cây hữu cơ</b>
                            <small>Thùng hữu cơ · Xanh lá</small>
                          </div>
                          <span className="tr-win__num">89%</span>
                          <span className="tr-win__chip">Độ tin cậy cao</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#eab308' }} />
                          <div>
                            <b>Bìa carton gấp phẳng</b>
                            <small>Thùng giấy · Vàng nhạt</small>
                          </div>
                          <span className="tr-win__num">91%</span>
                          <span className="tr-win__chip">Độ tin cậy cao</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#ef4444' }} />
                          <div>
                            <b>Pin tiểu đã qua sử dụng</b>
                            <small>Thu gom nguy hại · Đỏ</small>
                          </div>
                          <span className="tr-win__num">54%</span>
                          <span className="tr-win__chip tr-win__chip--warn">Cần sáng hơn</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#94a3b8' }} />
                          <div>
                            <b>Vỏ lon nhôm</b>
                            <small>Thùng kim loại · Xám bạc</small>
                          </div>
                          <span className="tr-win__num">87%</span>
                          <span className="tr-win__chip">Độ tin cậy cao</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="ly-piece ly-piece--note tr-note"
                  aria-hidden="true"
                  data-ly-steps="700"
                >
                  <div className="tr-note__top">
                    <p className="tr-note__title">Kết quả tức thì</p>
                    <span className="tr-win__chip">250 ms</span>
                  </div>
                  <div className="tr-note__line" data-step>
                    <i>✓</i>
                    <span>
                      Nhãn khớp: <b>Chai nhựa PET (94%)</b>
                    </span>
                  </div>
                  <div className="tr-note__line" data-step>
                    <i>✓</i>
                    <span>
                      Bỏ vào <b>Thùng xanh dương</b>
                    </span>
                  </div>
                  <div className="tr-note__line" data-step>
                    <i>✓</i>
                    <span>
                      Đã lưu vào <b>Lịch sử trình duyệt</b>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="scanner" aria-labelledby="scanner-h">
          <div className="wrap">
            <div className="section-head" style={{ marginBottom: 'var(--s-5)' }}>
              <h2 id="scanner-h">
                Quét webcam hoặc tải ảnh rác.{' '}
                <span className="muted">Dùng link Teachable Machine, 3 tệp model hoặc Chế độ Demo.</span>
              </h2>
            </div>

            <div className="tr-app">
              <ModelSelector
                activeMode={activeMode}
                loadedModel={loadedModel}
                loading={modelLoading}
                error={modelError}
                onLoadUrl={handleLoadUrl}
                onLoadFiles={handleLoadFiles}
                onUseDemo={handleUseDemo}
              />

              <div className="tr-app__grid">
                <div className="tr-panel">
                  <div className="tr-panel__head">
                    <h3 className="tr-panel__title">2. Đầu vào hình ảnh</h3>
                    <div className="tr-tabs" role="tablist" aria-label="Chọn cách nhập ảnh">
                      <button
                        type="button"
                        role="tab"
                        className="tr-tab"
                        aria-selected={scanTab === 'image'}
                        onClick={() => setScanTab('image')}
                      >
                        <ImageIcon size={16} aria-hidden="true" />
                        Tải ảnh
                      </button>
                      <button
                        type="button"
                        role="tab"
                        className="tr-tab"
                        aria-selected={scanTab === 'camera'}
                        onClick={() => setScanTab('camera')}
                      >
                        <Camera size={16} aria-hidden="true" />
                        Webcam trực tiếp
                      </button>
                    </div>
                  </div>

                  {scanTab === 'camera' ? (
                    <CameraScanner loadedModel={loadedModel} onPredictions={handlePredictions} />
                  ) : (
                    <ImageUploader
                      loadedModel={loadedModel}
                      onPredictions={handlePredictions}
                      onScanComplete={(items) => savePredictionRecord(items, 'image')}
                    />
                  )}
                </div>

                <div className="stack-4">
                  <ResultPanel
                    predictions={predictions}
                    isDemo={loadedModel.kind === 'demo'}
                    savedNotice={savedNotice}
                    onSaveResult={() => savePredictionRecord(predictions, lastSource)}
                  />
                  <ScanHistory records={history} onClear={handleClearHistory} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section ground-surface"
          id="how-it-works"
          aria-labelledby="how-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="how-h">
                Ba cách kết nối model Teachable Machine.{' '}
                <span className="muted">Chạy trực tiếp trên WebGL mà không cần máy chủ backend.</span>
              </h2>
            </div>

            <div className="grid">
              <article className="card span-4">
                <Sparkles size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3>Thử ngay với Chế độ Demo</h3>
                <p>
                  Chưa kịp huấn luyện model trên Teachable Machine vẫn có thể kiểm tra camera, tải ảnh, thanh độ tin cậy và lịch sử lưu cục bộ.
                </p>
              </article>
              <article className="card span-4">
                <Link2 size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3>Dán đường dẫn chia sẻ</h3>
                <p>
                  Xuất model dạng Upload my model trên Teachable Machine, sao chép URL và dán vào ô nhập để tải tự động tệp cấu hình.
                </p>
              </article>
              <article className="card span-4">
                <Upload size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3>Nạp 3 tệp TensorFlow.js</h3>
                <p>
                  Tải gói TensorFlow.js về máy gồm model.json, metadata.json và weights.bin rồi chọn cùng lúc cả 3 tệp để chạy ngoại tuyến.
                </p>
              </article>
            </div>

            <div className="stats tr-stats-row" data-moment="counter-rolls">
              <div>
                <p className="t-small muted">Kích thước ảnh đầu vào chuẩn của MobileNet</p>
                <p className="t-stat">224 px</p>
              </div>
              <div>
                <p className="t-small muted">Chu kỳ suy luận khung hình webcam</p>
                <p className="t-stat">250 ms</p>
              </div>
              <div>
                <p className="t-small muted">Số tệp cần khi tải model từ máy</p>
                <p className="t-stat">3 tệp</p>
              </div>
              <div>
                <p className="t-small muted">Dữ liệu ảnh gửi ra máy chủ ngoài</p>
                <p className="t-stat">0 MB</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="guide" aria-labelledby="guide-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="guide-h">
                Quy chuẩn thùng rác.{' '}
                <span className="muted">Tự động nhận diện nhãn tiếng Việt và tiếng Anh.</span>
              </h2>
            </div>

            <ul className="rows">
              {WASTE_GUIDE_LIST.map((item) => (
                <li key={item.categoryId}>
                  <span className="rows__name tr-bin-row-label">
                    <span
                      className="tr-bin-dot"
                      style={{ backgroundColor: item.binColor }}
                      aria-hidden="true"
                    />
                    {item.labelVi}
                  </span>
                  <span className="rows__value">{item.binName}</span>
                  <p>{item.instructions[0]}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section ground-surface" id="faq" aria-labelledby="faq-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="faq-h">Câu hỏi thường gặp</h2>
            </div>

            <div className="faq">
              <div className="faq__item">
                <h3>Chưa có model Teachable Machine thì thử trang web như thế nào?</h3>
                <p>
                  Trang web bật sẵn Chế độ Demo với 5 nhóm rác phổ biến để bạn quét thử hoặc tải ảnh lên ngay lập tức. Khi đã huấn luyện xong model trên teachablemachine.withgoogle.com, bạn chỉ cần chuyển sang tab Dán link TM hoặc Tải 3 tệp model.
                </p>
              </div>
              <div className="faq__item">
                <h3>Xuất model từ Teachable Machine theo định dạng nào là đúng?</h3>
                <p>
                  Trong Teachable Machine Image Project, chọn Export Model rồi chọn tab TensorFlow.js. Bạn có thể bấm Upload my model để lấy đường dẫn chia sẻ, hoặc bấm Download my model để tải về 3 tệp model.json, metadata.json và weights.bin.
                </p>
              </div>
              <div className="faq__item">
                <h3>Hình ảnh từ webcam và máy tính có bị gửi lên máy chủ không?</h3>
                <p>
                  Không. Toàn bộ quá trình suy luận chạy bằng TensorFlow.js ngay trong trình duyệt của bạn, và lịch sử 50 lượt gần nhất chỉ lưu trong localStorage trên thiết bị.
                </p>
              </div>
              <div className="faq__item">
                <h3>Đặt tên lớp rác tự do trong model thì hệ thống có hiểu không?</h3>
                <p>
                  Có. Bộ ánh xạ tự động loại bỏ dấu tiếng Việt và nhận diện từ khóa phổ biến như nhựa, plastic, giấy, carton, thủy tinh, kim loại, hữu cơ, pin, nguy hại; các nhãn đặc thù khác sẽ hiển thị hướng dẫn kiểm tra chung.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Phân loại rác ngay trên trình duyệt của bạn</h2>
              <p className="t-lead">
                Gắn link Teachable Machine hoặc dùng Chế độ Demo để kiểm tra luồng nhận diện.
              </p>
            </div>
            <a className="btn btn--primary btn--xl btn--wide" href="#scanner">
              Mở máy quét
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </a>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-5">
                <a className="nav__logo" href="#top">
                  TachRac
                </a>
                <p className="footer__lede">
                  Công cụ phân loại rác bằng Teachable Machine chạy 100% trên trình duyệt.
                </p>
              </div>
              <div className="span-3 start-7 footer__col">
                <h3>Ứng dụng</h3>
                <ul>
                  <li>
                    <a href="#scanner">Máy quét rác</a>
                  </li>
                  <li>
                    <a href="#how-it-works">Cách gắn model</a>
                  </li>
                </ul>
              </div>
              <div className="span-3 footer__col">
                <h3>Tài liệu</h3>
                <ul>
                  <li>
                    <a href="#guide">Quy chuẩn thùng rác</a>
                  </li>
                  <li>
                    <a href="#faq">Câu hỏi thường gặp</a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>© 2026 TachRac</span>
              <span>Suy luận cục bộ bằng TensorFlow.js và @teachablemachine/image</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
