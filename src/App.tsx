import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  ScanSearch,
  Ruler,
  Lightbulb,
  User,
  Cpu,
  FlaskConical,
  BookOpen,
} from 'lucide-react';
import type { ModelMode, PredictionItem, ScanRecord } from './types/waste';
import { resolveWasteGuide, WASTE_GUIDE_LIST } from './data/wasteGuides';
import { USAGE_METRICS, USAGE_STEPS } from './data/usageGuide';
import { AI_MISTAKES } from './data/aiLimitations';
import { TEAM_MEMBERS } from './data/teamMembers';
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

const USAGE_ICONS = [ScanSearch, Ruler, Lightbulb];
const TEAM_ICONS = [User, Cpu, FlaskConical, BookOpen];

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
                Dùng thử{' '}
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
                    <p className="t-label">Khung dùng thử</p>
                    <a href="#scanner">
                      Bật webcam quét trực tiếp
                      <span>Hiện lớp AI đoán và tỉ lệ %</span>
                    </a>
                    <a href="#scanner">
                      Gắn link hoặc 3 tệp model
                      <span>Chạy model Teachable Machine</span>
                    </a>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">Nội dung đồ án</p>
                    <a href="#how-to-use">
                      Hướng dẫn dùng
                      <span>Vật thể, khoảng cách 20–40 cm</span>
                    </a>
                    <a href="#ai-mistakes">
                      AI sai khi nào?
                      <span>5 trường hợp hay nhầm lẫn</span>
                    </a>
                  </div>
                  <a className="menu-card span-3 start-10" href="#team">
                    <div
                      className="panel"
                      style={{ padding: '16px', display: 'grid', alignContent: 'center' }}
                    >
                      <p className="t-label muted">Đồ án 2 · CSC00004</p>
                      <p className="t-card" style={{ marginTop: '6px' }}>
                        Nhóm phát triển TachRac — Khoa CNTT, ĐH KHTN ĐHQG-HCM
                      </p>
                    </div>
                    <span className="t-card">Thành viên nhóm</span>
                    <span className="t-small muted">Phân công huấn luyện & kiểm thử</span>
                  </a>
                </div>
              </div>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#how-to-use">
                Hướng dẫn
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#ai-mistakes">
                AI sai khi nào?
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#team">
                Thành viên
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
                <h1 id="hero-h">TachRac: AI phân loại rác trên trình duyệt</h1>
                <p className="hero__lead">
                  TachRac dùng Teachable Machine phân loại rác qua webcam hoặc ảnh tải lên, dành cho sinh viên và hộ gia đình (0 MB gửi ra ngoài).
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="#scanner">
                    Mở máy quét
                  </a>
                  <a className="btn btn--secondary" href="#how-to-use">
                    Xem hướng dẫn dùng
                  </a>
                </div>
                <p className="hero__proof">
                  Đồ án 2 CSC00004 · Hỗ trợ Link Teachable Machine, 3 tệp model và Chế độ Demo.
                </p>
              </div>

              <div
                className="hero__art span-6 start-7"
                role="img"
                aria-label="Giao diện phân loại rác TachRac hiển thị lớp dự đoán, tỉ lệ phần trăm và thùng rác"
              >
                <div className="ly-piece ly-piece--main tr-win" aria-hidden="true">
                  <div className="tr-win__bar">
                    <span className="tr-win__dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>TachRac · Teachable Machine (224 × 224 px)</span>
                  </div>
                  <div className="tr-win__body">
                    <div className="tr-win__side">
                      <span className="is-on">
                        <i />
                        Dùng thử
                      </span>
                      <span>
                        <i />
                        Link TM
                      </span>
                      <span>
                        <i />
                        Tải 3 tệp
                      </span>
                      <span>
                        <i />
                        Lịch sử
                      </span>
                      <span className="tr-win__side-label">Nhóm rác</span>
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
                        <p className="tr-win__head-title">Kết quả nhận diện</p>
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
                          <span className="tr-win__chip">Đoán chuẩn</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#22c55e' }} />
                          <div>
                            <b>Vỏ trái cây hữu cơ</b>
                            <small>Thùng hữu cơ · Xanh lá</small>
                          </div>
                          <span className="tr-win__num">89%</span>
                          <span className="tr-win__chip">Đoán chuẩn</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#eab308' }} />
                          <div>
                            <b>Bìa carton gấp phẳng</b>
                            <small>Thùng giấy · Vàng nhạt</small>
                          </div>
                          <span className="tr-win__num">91%</span>
                          <span className="tr-win__chip">Đoán chuẩn</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#ef4444' }} />
                          <div>
                            <b>Pin tiểu cũ</b>
                            <small>Thu gom nguy hại · Đỏ</small>
                          </div>
                          <span className="tr-win__num">54%</span>
                          <span className="tr-win__chip tr-win__chip--warn">Thiếu sáng</span>
                        </div>
                        <div className="tr-win__row">
                          <span className="tr-win__dot" style={{ background: '#94a3b8' }} />
                          <div>
                            <b>Vỏ lon nhôm</b>
                            <small>Thùng kim loại · Xám bạc</small>
                          </div>
                          <span className="tr-win__num">87%</span>
                          <span className="tr-win__chip">Đoán chuẩn</span>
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
                    <p className="tr-note__title">Lớp AI dự đoán</p>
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
                      Gợi ý: <b>Thùng xanh dương</b>
                    </span>
                  </div>
                  <div className="tr-note__line" data-step>
                    <i>✓</i>
                    <span>
                      Lưu tại <b>Trình duyệt (0 MB tải lên)</b>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="scanner" aria-labelledby="scanner-h">
          <div className="wrap">
            <div className="section-head" style={{ marginBottom: 'var(--s-3)' }}>
              <h2 id="scanner-h">
                Khung dùng thử máy quét rác TachRac.{' '}
                <span className="muted">Bật camera hoặc tải ảnh để xem lớp AI đoán và tỉ lệ phần trăm.</span>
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
                    <h3 className="tr-block-title">2. Bật webcam hoặc tải ảnh rác</h3>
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
                  aria-label="Sơ đồ luồng suy luận TachRac từ camera 224x224 qua TensorFlow.js tới 6 nhóm thùng rác"
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--line)',
                    borderRadius: 'var(--r-md)',
                    padding: '12px 14px',
                  }}
                >
                  <svg
                    viewBox="0 0 560 172"
                    width="560"
                    height="172"
                    aria-hidden="true"
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  >
                    <rect x="8" y="8" width="146" height="156" rx="10" fill="#1a1a1a" stroke="#2f3430" />
                    <text x="81" y="30" textAnchor="middle" fill="#dafa9c" fontSize="13" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Đầu vào 224 × 224
                    </text>
                    <rect x="22" y="42" width="118" height="50" rx="8" fill="#0f0f0f" stroke="#3a3f3b" />
                    <text x="81" y="65" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="500" fontFamily="Manrope, sans-serif">
                      Webcam trực tiếp
                    </text>
                    <text x="81" y="83" textAnchor="middle" fill="#8f8f8f" fontSize="12" fontFamily="Manrope, sans-serif">
                      Cách 20–40 cm
                    </text>
                    <rect x="22" y="102" width="118" height="50" rx="8" fill="#0f0f0f" stroke="#3a3f3b" />
                    <text x="81" y="125" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="500" fontFamily="Manrope, sans-serif">
                      Ảnh tải lên
                    </text>
                    <text x="81" y="143" textAnchor="middle" fill="#8f8f8f" fontSize="12" fontFamily="Manrope, sans-serif">
                      JPG / PNG / WebP
                    </text>

                    <path d="M158 67 H194 M158 127 H194 M194 67 V127 M194 86 H218" stroke="#dafa9c" strokeWidth="1.5" fill="none" />

                    <rect x="218" y="34" width="132" height="104" rx="10" fill="#1a1a1a" stroke="#dafa9c" strokeWidth="1.5" />
                    <text x="284" y="72" textAnchor="middle" fill="#dafa9c" fontSize="14" fontWeight="600" fontFamily="Manrope, sans-serif">
                      TensorFlow.js
                    </text>
                    <text x="284" y="95" textAnchor="middle" fill="#ffffff" fontSize="13" fontFamily="Manrope, sans-serif">
                      MobileNet cục bộ
                    </text>
                    <text x="284" y="118" textAnchor="middle" fill="#dafa9c" fontSize="12" fontFamily="JetBrains Mono, monospace">
                      0 MB gửi đi
                    </text>

                    <path d="M350 86 H380" stroke="#dafa9c" strokeWidth="1.5" fill="none" />

                    {[
                      { y: 8, label: 'Nhựa · Xanh dương', w: 120, color: '#3b82f6' },
                      { y: 34, label: 'Giấy · Vàng nhạt', w: 96, color: '#eab308' },
                      { y: 60, label: 'Thủy tinh · Ngọc', w: 72, color: '#14b8a6' },
                      { y: 86, label: 'Kim loại · Xám', w: 84, color: '#94a3b8' },
                      { y: 112, label: 'Hữu cơ · Xanh lá', w: 108, color: '#22c55e' },
                      { y: 138, label: 'Nguy hại · Đỏ', w: 60, color: '#ef4444' },
                    ].map((bin) => (
                      <g key={bin.label}>
                        <rect x="380" y={bin.y} width="170" height="22" rx="5" fill="#1a1a1a" stroke="#2f3430" />
                        <rect x="388" y={bin.y + 17} width={bin.w} height="2.5" rx="1.25" fill={bin.color} />
                        <text x="388" y={bin.y + 13} fill="#ffffff" fontSize="12" fontFamily="Manrope, sans-serif">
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
          id="how-to-use"
          aria-labelledby="how-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="how-h">
                Hướng dẫn dùng máy quét rác TachRac.{' '}
                <span className="muted">Đưa đúng vật thể, giữ khoảng cách 20–40 cm để AI đoán đúng.</span>
              </h2>
            </div>

            <div className="grid">
              {USAGE_STEPS.map((step, index) => {
                const Icon = USAGE_ICONS[index] ?? ScanSearch;
                return (
                  <article key={step.id} className="card span-4">
                    <Icon size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    <h3>{step.title}</h3>
                    <p>{step.summary}</p>
                  </article>
                );
              })}
            </div>

            <div className="stats tr-stats-row" data-moment="counter-rolls">
              {USAGE_METRICS.map((metric) => (
                <div key={metric.label}>
                  <p className="t-label muted">{metric.label}</p>
                  <p className="t-stat">{metric.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="ai-mistakes" aria-labelledby="mistakes-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="mistakes-h">
                AI sai khi nào?{' '}
                <span className="muted">5 trường hợp phân loại rác dễ nhầm và cách khắc phục.</span>
              </h2>
            </div>

            <div className="grid grid--top">
              <ul className="rows span-5">
                {AI_MISTAKES.map((item) => (
                  <li key={item.id}>
                    <span className="rows__name">{item.situation}</span>
                    <span className="rows__value">{item.fix}</span>
                    <p>{item.cause}</p>
                  </li>
                ))}
              </ul>

              <div className="span-6 start-7 tr-diagram-panel">
                <div
                  role="img"
                  aria-label="Ngưỡng tin cậy khi phân loại rác và 6 màu thùng thu gom tương ứng"
                >
                  <p className="t-label muted" style={{ marginBottom: '12px' }}>
                    Ngưỡng đọc tỉ lệ phần trăm trên TachRac
                  </p>
                  <svg viewBox="0 0 560 220" width="560" height="220" aria-hidden="true">
                    <rect x="8" y="10" width="544" height="58" rx="10" fill="#0f0f0f" stroke="#22c55e" strokeWidth="1.5" />
                    <text x="24" y="36" fill="#22c55e" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      80% – 100%
                    </text>
                    <text x="150" y="36" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Nhận diện ổn định
                    </text>
                    <text x="24" y="56" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">
                      Ánh sáng tốt, nền gọn, vật thể tách biệt — yên tâm phân loại theo thùng gợi ý.
                    </text>

                    <rect x="8" y="80" width="544" height="58" rx="10" fill="#0f0f0f" stroke="#eab308" strokeWidth="1.5" />
                    <text x="24" y="106" fill="#eab308" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      60% – 79%
                    </text>
                    <text x="150" y="106" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Độ tin cậy trung bình
                    </text>
                    <text x="24" y="126" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">
                      Nên xoay nhẹ vật thể để lộ nhãn hoặc giữ yên camera thêm 1 giây.
                    </text>

                    <rect x="8" y="150" width="544" height="58" rx="10" fill="#0f0f0f" stroke="#ef4444" strokeWidth="1.5" />
                    <text x="24" y="176" fill="#ef4444" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      Dưới 60%
                    </text>
                    <text x="150" y="176" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Cảnh báo dễ đoán sai
                    </text>
                    <text x="24" y="196" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">
                      Thường do ngược sáng, có nhiều vật cùng lúc hoặc lớp rác chưa có trong dữ liệu huấn luyện.
                    </text>
                  </svg>
                </div>

                <div className="tr-bin-legend" aria-label="Quy chuẩn 6 màu thùng rác">
                  {WASTE_GUIDE_LIST.map((bin) => (
                    <span key={bin.categoryId} className="tr-label-chip">
                      <span
                        className="tr-bin-dot"
                        style={{ backgroundColor: bin.binColor, marginRight: '6px' }}
                        aria-hidden="true"
                      />
                      {bin.labelVi}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section ground-surface" id="team" aria-labelledby="team-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="team-h">
                Thành viên nhóm phát triển TachRac.{' '}
                <span className="muted">Đồ án 2 — CSC00004 Nhập môn Công nghệ Thông tin.</span>
              </h2>
            </div>

            <div className="grid">
              {TEAM_MEMBERS.map((member, index) => {
                const Icon = TEAM_ICONS[index] ?? User;
                return (
                  <article key={member.id} className="card span-3">
                    <Icon size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    <h3>{member.name}</h3>
                    <p className="t-label muted">{member.studentId}</p>
                    <p style={{ fontWeight: 500 }}>{member.role}</p>
                    <p>{member.contribution}</p>
                  </article>
                );
              })}
            </div>

            <p className="t-body tr-team-note">
              Khoa Công nghệ Thông tin — Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM. Thành viên cập nhật trực tiếp họ tên, MSSV và đóng góp tại tệp src/data/teamMembers.ts trên GitHub.
            </p>
          </div>
        </section>
      </main>

      <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Thử máy quét rác TachRac ngay trên điện thoại</h2>
              <p className="t-lead">
                Gắn link Teachable Machine hoặc dùng Chế độ Demo, quét trực tiếp qua GitHub Pages.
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
                  Website phân loại rác bằng Teachable Machine — Đồ án 2 CSC00004.
                </p>
              </div>
              <div className="span-3 start-7 footer__col">
                <h3>Nội dung</h3>
                <ul>
                  <li>
                    <a href="#top">Giới thiệu</a>
                  </li>
                  <li>
                    <a href="#scanner">Khung dùng thử</a>
                  </li>
                  <li>
                    <a href="#how-to-use">Hướng dẫn dùng</a>
                  </li>
                </ul>
              </div>
              <div className="span-3 footer__col">
                <h3>Nhóm thực hiện</h3>
                <ul>
                  <li>
                    <a href="#ai-mistakes">AI sai khi nào?</a>
                  </li>
                  <li>
                    <a href="#team">Thành viên nhóm</a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>© 2026 TachRac · Đồ án 2 CSC00004</span>
              <span>Chạy 100% trên trình duyệt bằng TensorFlow.js và @teachablemachine/image</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
