import { useCallback, useEffect, useState } from 'react';
import { Camera, Image as ImageIcon, ArrowLeft } from 'lucide-react';
import type { ModelMode, PredictionItem, ScanRecord } from '../types/waste';
import { resolveWasteGuide, WASTE_GUIDE_LIST } from '../data/wasteGuides';
import {
  createDemoModel,
  disposeModel,
  loadModelFromFiles,
  loadModelFromUrl,
  type LoadedModel,
} from '../services/tmModel';
import { appendHistory, clearHistory, loadHistory } from '../services/historyStorage';
import { ModelSelector } from '../components/ModelSelector';
import { CameraScanner } from '../components/CameraScanner';
import { ImageUploader } from '../components/ImageUploader';
import { ResultPanel } from '../components/ResultPanel';
import { ScanHistory } from '../components/ScanHistory';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { initTasteKit } from '../lib/initTasteKit';

export default function ScannerPage() {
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
      <SiteHeader currentPage="scanner" />

      <main id="top">
        <section
          className="section tr-scanner-page"
          id="scanner-workspace"
          data-enter
          aria-labelledby="scanner-title"
        >
          <div className="wrap">
            <div className="section-head section-head--split" style={{ marginBottom: 'var(--s-4)' }}>
              <div>
                <h1 id="scanner-title" className="t-h2">
                  Trang quét rác AI TachRac.{' '}
                  <span className="muted">Webcam, ảnh hoặc Teachable Machine.</span>
                </h1>
              </div>
              <a className="btn btn--secondary" href="./">
                <ArrowLeft size={16} aria-hidden="true" />
                Về trang giới thiệu
              </a>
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
                    <h2 className="tr-block-title">2. Bật webcam hoặc tải ảnh rác</h2>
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

              <div
                className="span-6 start-7 tr-stage-panel"
                data-glow="edge-glow"
                data-glow-params='{"radius":20,"idle":0.3}'
              >
                <div
                  className="panel tr-fx-stage"
                  data-moment="cursor-spotlight"
                  data-moment-opts='{"rest":[0.7,0.3],"radius":360}'
                  role="img"
                  aria-label="Sơ đồ luồng suy luận TachRac từ camera 224x224 qua TensorFlow.js tới 6 nhóm thùng rác"
                >
                  <div
                    className="frame__fx"
                    data-fx="grain-gradient"
                    data-fx-seed="11"
                    aria-hidden="true"
                  />
                  <svg
                    viewBox="0 0 560 190"
                    width="560"
                    height="190"
                    aria-hidden="true"
                    style={{ width: '100%', height: 'auto', display: 'block', position: 'relative', zIndex: 1 }}
                  >
                    <rect x="8" y="10" width="146" height="170" rx="10" fill="#141816" fillOpacity="0.92" stroke="#2f3430" />
                    <text x="81" y="34" textAnchor="middle" fill="#dafa9c" fontSize="13" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Đầu vào 224 × 224
                    </text>
                    <rect x="22" y="48" width="118" height="54" rx="8" fill="#0f0f0f" stroke="#3a3f3b" />
                    <text x="81" y="73" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="500" fontFamily="Manrope, sans-serif">
                      Webcam trực tiếp
                    </text>
                    <text x="81" y="91" textAnchor="middle" fill="#c7ccc7" fontSize="12" fontFamily="Manrope, sans-serif">
                      Cách 20–40 cm
                    </text>
                    <rect x="22" y="114" width="118" height="54" rx="8" fill="#0f0f0f" stroke="#3a3f3b" />
                    <text x="81" y="139" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="500" fontFamily="Manrope, sans-serif">
                      Ảnh tải lên
                    </text>
                    <text x="81" y="157" textAnchor="middle" fill="#c7ccc7" fontSize="12" fontFamily="Manrope, sans-serif">
                      JPG / PNG / WebP
                    </text>

                    <path d="M158 75 H194 M158 141 H194 M194 75 V141 M194 95 H218" stroke="#141816" strokeWidth="2" fill="none" />

                    <rect x="218" y="40" width="132" height="110" rx="10" fill="#141816" fillOpacity="0.95" stroke="#dafa9c" strokeWidth="1.5" />
                    <text x="284" y="80" textAnchor="middle" fill="#dafa9c" fontSize="14" fontWeight="600" fontFamily="Manrope, sans-serif">
                      TensorFlow.js
                    </text>
                    <text x="284" y="104" textAnchor="middle" fill="#ffffff" fontSize="13" fontFamily="Manrope, sans-serif">
                      MobileNet cục bộ
                    </text>
                    <text x="284" y="128" textAnchor="middle" fill="#dafa9c" fontSize="12" fontFamily="JetBrains Mono, monospace">
                      0 MB gửi đi
                    </text>

                    <path d="M350 95 H380" stroke="#141816" strokeWidth="2" fill="none" />

                    {[
                      { y: 10, label: 'Nhựa · Xanh dương', w: 120, color: '#3b82f6' },
                      { y: 39, label: 'Giấy · Vàng nhạt', w: 96, color: '#eab308' },
                      { y: 68, label: 'Thủy tinh · Ngọc', w: 72, color: '#14b8a6' },
                      { y: 97, label: 'Kim loại · Xám', w: 84, color: '#94a3b8' },
                      { y: 126, label: 'Hữu cơ · Xanh lá', w: 108, color: '#22c55e' },
                      { y: 155, label: 'Nguy hại · Đỏ', w: 60, color: '#ef4444' },
                    ].map((bin) => (
                      <g key={bin.label}>
                        <rect x="380" y={bin.y} width="170" height="24" rx="6" fill="#141816" fillOpacity="0.92" stroke="#2f3430" />
                        <rect x="388" y={bin.y + 18} width={bin.w} height="3" rx="1.5" fill={bin.color} />
                        <text x="388" y={bin.y + 14} fill="#ffffff" fontSize="12" fontFamily="Manrope, sans-serif">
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

        <section className="section ground-surface" id="bin-guide" aria-labelledby="bin-guide-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="bin-guide-h">
                Tra cứu nhanh 6 màu thùng rác TachRac.{' '}
                <span className="muted">Tự động khớp theo nhãn tiếng Việt và tiếng Anh.</span>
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
      </main>

      <SiteFooter currentPage="scanner" />
    </>
  );
}
