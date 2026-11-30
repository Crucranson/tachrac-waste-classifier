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
                Máy quét rác TachRac.{' '}
                <span className="muted">Dùng link Teachable Machine, 3 tệp model hoặc Chế độ Demo.</span>
              </h2>
            </div>

            <div className="grid grid--top">
              <div className="span-5 tr-controls-col">
                <ModelSelector
                  activeMode={activeMode}
                  loadedModel={loadedModel}
                  loading={modelLoading}
                  error={modelError}
                  onLoadUrl={handleLoadUrl}
                  onLoadFiles={handleLoadFiles}
                  onUseDemo={handleUseDemo}
                />

                <div className="tr-control-block">
                  <div className="tr-block-head">
                    <h3 className="tr-block-title">2. Đầu vào quét rác</h3>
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
              </div>

              <div className="span-6 start-7 tr-stage-panel">
                <div
                  className="panel"
                  role="img"
                  aria-label="Sơ đồ mô hình nhận diện rác TensorFlow.js từ ảnh đầu vào 224x224 đến phân loại 6 nhóm thùng rác"
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--line)',
                    borderRadius: 'var(--r-md)',
                    padding: '16px',
                  }}
                >
                  <svg viewBox="0 0 560 300" width="560" height="300" aria-hidden="true" style={{ width: '100%', height: 'auto', display: 'block' }}>
                    <rect x="10" y="18" width="150" height="264" rx="12" fill="#1a1a1a" stroke="#2f3430" />
                    <text x="85" y="48" textAnchor="middle" fill="#dafa9c" fontSize="13" fontWeight="600" fontFamily="Manrope, sans-serif">Đầu vào 224 × 224</text>
                    <rect x="26" y="70" width="118" height="84" rx="8" fill="#0f0f0f" stroke="#3a3f3b" />
                    <text x="85" y="108" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="500" fontFamily="Manrope, sans-serif">Webcam trực tiếp</text>
                    <text x="85" y="130" textAnchor="middle" fill="#8f8f8f" fontSize="13" fontFamily="Manrope, sans-serif">250 ms / khung</text>
                    <rect x="26" y="172" width="118" height="84" rx="8" fill="#0f0f0f" stroke="#3a3f3b" />
                    <text x="85" y="210" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="500" fontFamily="Manrope, sans-serif">Ảnh tải lên</text>
                    <text x="85" y="232" textAnchor="middle" fill="#8f8f8f" fontSize="13" fontFamily="Manrope, sans-serif">JPG / PNG / WebP</text>

                    <path d="M164 112 H204 M164 214 H204 M204 112 V214 M204 150 H226" stroke="#dafa9c" strokeWidth="1.5" fill="none" />

                    <rect x="226" y="76" width="128" height="148" rx="12" fill="#1a1a1a" stroke="#dafa9c" strokeWidth="1.5" />
                    <text x="290" y="128" textAnchor="middle" fill="#dafa9c" fontSize="14" fontWeight="600" fontFamily="Manrope, sans-serif">TensorFlow.js</text>
                    <text x="290" y="154" textAnchor="middle" fill="#ffffff" fontSize="13" fontFamily="Manrope, sans-serif">MobileNet cục bộ</text>
                    <text x="290" y="182" textAnchor="middle" fill="#dafa9c" fontSize="13" fontFamily="JetBrains Mono, monospace">0 MB gửi đi</text>

                    <path d="M354 150 H386" stroke="#dafa9c" strokeWidth="1.5" fill="none" />

                    {[
                      { y: 20, label: 'Nhựa · Xanh dương', w: 120, color: '#3b82f6' },
                      { y: 64, label: 'Giấy · Vàng nhạt', w: 96, color: '#eab308' },
                      { y: 108, label: 'Thủy tinh · Ngọc', w: 72, color: '#14b8a6' },
                      { y: 152, label: 'Kim loại · Xám', w: 84, color: '#94a3b8' },
                      { y: 196, label: 'Hữu cơ · Xanh lá', w: 108, color: '#22c55e' },
                      { y: 240, label: 'Nguy hại · Đỏ', w: 60, color: '#ef4444' },
                    ].map((bin) => (
                      <g key={bin.label}>
                        <rect x="386" y={bin.y} width="164" height="36" rx="8" fill="#1a1a1a" stroke="#2f3430" />
                        <rect x="394" y={bin.y + 26} width={bin.w} height="4" rx="2" fill={bin.color} />
                        <text x="396" y={bin.y + 19} fill="#ffffff" fontSize="13" fontFamily="Manrope, sans-serif">
                          {bin.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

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
        </section>

        <section
          className="section ground-surface"
          id="how-it-works"
          aria-labelledby="how-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="how-h">
                3 cách gắn model Teachable Machine.{' '}
                <span className="muted">Chạy WebGL cục bộ, không cần backend.</span>
              </h2>
            </div>

            <div className="grid">
              <article className="card span-4">
                <Sparkles size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3>Thử TachRac với Chế độ Demo</h3>
                <p>
                  Kiểm tra ngay webcam, tải ảnh và lịch sử khi bạn chưa huấn luyện model riêng.
                </p>
              </article>
              <article className="card span-4">
                <Link2 size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3>Dán link model Teachable Machine</h3>
                <p>
                  Dán URL xuất từ Teachable Machine để tải tự động tệp cấu hình và trọng số.
                </p>
              </article>
              <article className="card span-4">
                <Upload size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3>Nạp 3 tệp model từ máy</h3>
                <p>
                  Chọn model.json, metadata.json và weights.bin để phân loại ngoại tuyến.
                </p>
              </article>
            </div>

            <div className="stats tr-stats-row" data-moment="counter-rolls">
              <div>
                <p className="t-label muted">Kích thước đầu vào</p>
                <p className="t-stat">224 px</p>
              </div>
              <div>
                <p className="t-label muted">Chu kỳ quét webcam</p>
                <p className="t-stat">250 ms</p>
              </div>
              <div>
                <p className="t-label muted">Số tệp model tải lên</p>
                <p className="t-stat">3 tệp</p>
              </div>
              <div>
                <p className="t-label muted">Ảnh gửi ra ngoài</p>
                <p className="t-stat">0 MB</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="guide" aria-labelledby="guide-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="guide-h">
                Quy chuẩn thùng rác TachRac.{' '}
                <span className="muted">Khớp tự động nhãn Việt và Anh.</span>
              </h2>
            </div>

            <div className="grid grid--top">
              <ul className="rows span-5">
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
                    <span className="rows__value">
                      {item.binName.replace(/^[^(]+\(([^)]+)\)$/, '$1')}
                    </span>
                    <p>{item.instructions[0]}</p>
                  </li>
                ))}
              </ul>

              <div
                className="span-6 start-7 tr-diagram-panel"
                role="img"
                aria-label="Sơ đồ ánh xạ 6 nhóm nhãn rác sang màu thùng thu gom tương ứng"
              >
                <p className="t-label muted">Bản đồ phân luồng nhãn Teachable Machine</p>
                <svg viewBox="0 0 560 360" width="560" height="360" aria-hidden="true">
                  <rect x="8" y="132" width="156" height="96" rx="12" fill="#0f0f0f" stroke="#dafa9c" strokeWidth="1.5" />
                  <text x="86" y="175" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">Nhãn model</text>
                  <text x="86" y="198" textAnchor="middle" fill="#dafa9c" fontSize="13" fontFamily="Manrope, sans-serif">Việt / Anh / Không dấu</text>

                  {[
                    { y: 24, label: 'Nhựa tái chế · Xanh dương', color: '#3b82f6' },
                    { y: 80, label: 'Giấy & Carton · Vàng nhạt', color: '#eab308' },
                    { y: 136, label: 'Thủy tinh · Xanh ngọc', color: '#14b8a6' },
                    { y: 192, label: 'Kim loại · Xám bạc', color: '#94a3b8' },
                    { y: 248, label: 'Rác hữu cơ · Xanh lá', color: '#22c55e' },
                    { y: 304, label: 'Pin & Nguy hại · Đỏ', color: '#ef4444' },
                  ].map((lane) => (
                    <g key={lane.label}>
                      <path
                        d={`M164 180 C225 180, 225 ${lane.y + 20}, 280 ${lane.y + 20}`}
                        fill="none"
                        stroke="#3a3f3b"
                        strokeWidth="1.5"
                      />
                      <rect x="280" y={lane.y} width="272" height="40" rx="8" fill="#0f0f0f" stroke="#2f3430" />
                      <circle cx="302" cy={lane.y + 20} r="6" fill={lane.color} />
                      <text x="320" y={lane.y + 25} fill="#ffffff" fontSize="14" fontFamily="Manrope, sans-serif">
                        {lane.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>
        </section>

        <section className="section ground-surface" id="faq" aria-labelledby="faq-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="faq-h">Hỏi đáp về máy quét rác TachRac</h2>
            </div>

            <div className="grid grid--top">
              <div className="faq span-5">
                <div className="faq__item">
                  <h3>Chưa có model Teachable Machine thì thử thế nào?</h3>
                  <p>
                    Trang web bật sẵn Chế độ Demo với 5 nhóm rác để bạn quét thử ngay, sau đó đổi sang link hoặc 3 tệp Teachable Machine bất cứ lúc nào.
                  </p>
                </div>
                <div className="faq__item">
                  <h3>Xuất model Teachable Machine định dạng nào?</h3>
                  <p>
                    Chọn Export Model rồi chọn TensorFlow.js: dùng Upload my model để lấy link, hoặc Download để lấy 3 tệp model.json, metadata.json và weights.bin.
                  </p>
                </div>
                <div className="faq__item">
                  <h3>Ảnh rác từ webcam có gửi lên máy chủ không?</h3>
                  <p>
                    Không. Toàn bộ suy luận chạy trên trình duyệt bằng TensorFlow.js, lịch sử 50 lượt chỉ lưu cục bộ trong localStorage trên máy bạn.
                  </p>
                </div>
                <div className="faq__item">
                  <h3>Đặt tên lớp rác tự do thì TachRac có hiểu không?</h3>
                  <p>
                    Có. Bộ ánh xạ tự bỏ dấu tiếng Việt và khớp từ khóa như nhựa, plastic, giấy, thủy tinh, kim loại, hữu cơ, pin, nguy hại.
                  </p>
                </div>
              </div>

              <div
                className="span-6 start-7 tr-diagram-panel"
                role="img"
                aria-label="Hướng dẫn 3 bước xuất model TensorFlow.js từ Teachable Machine"
              >
                <p className="t-label muted">3 bước xuất model từ Teachable Machine</p>
                <svg viewBox="0 0 560 320" width="560" height="320" aria-hidden="true">
                  <rect x="8" y="16" width="544" height="84" rx="10" fill="#0f0f0f" stroke="#2f3430" />
                  <circle cx="40" cy="58" r="16" fill="#dafa9c" />
                  <text x="40" y="63" textAnchor="middle" fill="#0f0f0f" fontSize="14" fontWeight="700" fontFamily="Manrope, sans-serif">1</text>
                  <text x="72" y="50" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">Huấn luyện Image Project trên Teachable Machine</text>
                  <text x="72" y="74" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">Tạo các lớp Nhựa, Giấy, Hữu cơ, Kim loại, Pin và bấm Train Model</text>

                  <rect x="8" y="118" width="544" height="84" rx="10" fill="#0f0f0f" stroke="#2f3430" />
                  <circle cx="40" cy="160" r="16" fill="#dafa9c" />
                  <text x="40" y="165" textAnchor="middle" fill="#0f0f0f" fontSize="14" fontWeight="700" fontFamily="Manrope, sans-serif">2</text>
                  <text x="72" y="152" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">Chọn Export Model → TensorFlow.js</text>
                  <text x="72" y="176" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">Upload my model để lấy link chia sẻ hoặc Download 3 tệp về máy</text>

                  <rect x="8" y="220" width="544" height="84" rx="10" fill="#0f0f0f" stroke="#dafa9c" strokeWidth="1.5" />
                  <circle cx="40" cy="262" r="16" fill="#dafa9c" />
                  <text x="40" y="267" textAnchor="middle" fill="#0f0f0f" fontSize="14" fontWeight="700" fontFamily="Manrope, sans-serif">3</text>
                  <text x="72" y="254" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">Nạp vào TachRac và quét trực tiếp</text>
                  <text x="72" y="278" fill="#dafa9c" fontSize="13" fontFamily="Manrope, sans-serif">Dán link hoặc chọn đủ model.json, metadata.json, weights.bin</text>
                </svg>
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
