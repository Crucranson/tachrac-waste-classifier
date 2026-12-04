import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, ArrowLeft, Loader2 } from 'lucide-react';
import type { PredictionItem, ScanRecord } from '../types/waste';
import { resolveWasteGuide } from '../data/wasteGuides';
import {
  createDemoModel,
  disposeModel,
  loadBuiltinModel,
  type LoadedModel,
} from '../services/tmModel';
import {
  loadObjectDetector,
  type LoadedObjectDetector,
} from '../services/objectDetector';
import {
  appendHistory,
  clearHistory,
  clearLastResult,
  loadHistory,
  loadLastResult,
  saveLastResult,
} from '../services/historyStorage';
import { BuiltinModelCard } from '../components/BuiltinModelCard';
import { CameraScanner } from '../components/CameraScanner';
import { ImageUploader } from '../components/ImageUploader';
import { ResultPanel } from '../components/ResultPanel';
import { ScanHistory } from '../components/ScanHistory';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { initTasteKit } from '../lib/initTasteKit';

export default function ScannerPage() {
  const [loadedModel, setLoadedModel] = useState<LoadedModel>(() => createDemoModel());
  const loadedModelRef = useRef<LoadedModel>(loadedModel);
  loadedModelRef.current = loadedModel;
  const [modelLoading, setModelLoading] = useState(true);
  const [objectDetector, setObjectDetector] = useState<LoadedObjectDetector | null>(null);
  const detectorRef = useRef<LoadedObjectDetector | null>(null);
  detectorRef.current = objectDetector;
  const [detectorStatus, setDetectorStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  const [scanTab, setScanTab] = useState<'camera' | 'image'>('image');
  const [initialRestored] = useState(() => loadLastResult());
  const [predictions, setPredictions] = useState<PredictionItem[]>(
    () => initialRestored?.predictions ?? []
  );
  const [lastSource, setLastSource] = useState<'camera' | 'image'>(
    () => initialRestored?.source ?? 'image'
  );
  const [restoredFromCookie, setRestoredFromCookie] = useState(() => initialRestored !== null);
  const [history, setHistory] = useState<ScanRecord[]>(() => loadHistory());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const isInputLoading = modelLoading || detectorStatus === 'loading';
  const inputLoadingDetail =
    modelLoading && detectorStatus === 'loading'
      ? 'Đang tải mô hình phân loại & bộ khoanh vùng...'
      : modelLoading
        ? 'Đang tải mô hình phân loại rác...'
        : 'Mô hình phân loại đã sẵn sàng · Đang tải bộ khoanh vùng...';

  useEffect(() => {
    initTasteKit();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadBuiltinModel()
      .then((model) => {
        if (!cancelled) {
          loadedModelRef.current = model;
          setLoadedModel(model);
        } else {
          disposeModel(model);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setModelLoading(false);
        }
      });

    void loadObjectDetector()
      .then((detector) => {
        if (!cancelled) {
          detectorRef.current = detector;
          setObjectDetector(detector);
          setDetectorStatus('ready');
        } else {
          detector.dispose();
        }
      })
      .catch((err) => {
        console.warn('[TachRac] Object detector unavailable, falling back to center-crop:', err);
        if (!cancelled) {
          setDetectorStatus('unavailable');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeModel(loadedModelRef.current);
      detectorRef.current?.dispose();
    };
  }, []);

  const handlePredictions = useCallback(
    (items: PredictionItem[], source: 'camera' | 'image') => {
      setPredictions(items);
      setLastSource(source);
      setRestoredFromCookie(false);
      setSavedNotice(null);
      saveLastResult({
        predictions: items,
        source,
        timestamp: Date.now(),
      });
    },
    []
  );

  const savePredictionRecord = useCallback(
    (items: PredictionItem[], source: 'camera' | 'image') => {
      if (items.length === 0) return;
      const now = Date.now();
      const top = items[0];
      const guide = resolveWasteGuide(top.className);
      const record: ScanRecord = {
        id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        className: top.className,
        categoryId: guide.categoryId,
        probability: top.probability,
        source,
      };
      saveLastResult({
        predictions: items,
        source,
        timestamp: now,
      });
      setHistory(appendHistory(record));
      setRestoredFromCookie(false);
      setSavedNotice('Đã lưu vào Cookie (30 ngày)');
    },
    []
  );

  const handleClearHistory = useCallback(() => {
    clearHistory();
    clearLastResult();
    setHistory([]);
    setSavedNotice(null);
    setRestoredFromCookie(false);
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
            <div className="section-head section-head--split tr-page-head">
              <div>
                <h1 id="scanner-title" className="t-h2">
                  Quét phân loại rác
                </h1>
                <p className="t-body muted tr-page-sub">
                  Bật webcam hoặc tải ảnh rác lên — xử lý 100% cục bộ ngay trên trình duyệt.
                </p>
              </div>
              <div className="btn-row tr-head-actions">
                <a className="btn btn--secondary" href="guide.html">
                  Hướng dẫn &amp; Video
                </a>
                <a className="btn btn--secondary" href="./">
                  <ArrowLeft size={16} aria-hidden="true" />
                  Giới thiệu
                </a>
              </div>
            </div>

            <div className="grid grid--top">
              <div className="span-6 tr-controls-col">
                <BuiltinModelCard
                  loadedModel={loadedModel}
                  loading={modelLoading}
                  detectorStatus={detectorStatus}
                />

                <div
                  className={`tr-control-block tr-surface-card tr-input-card ${isInputLoading ? 'is-loading' : ''}`}
                  data-glow="edge-glow"
                  data-glow-params='{"radius":20,"idle":0.25}'
                  tabIndex={-1}
                  aria-busy={isInputLoading}
                >
                  <div className="tr-input-body" aria-hidden={isInputLoading || undefined}>
                    <div className="tr-block-head">
                      <h2 className="tr-block-title">Đầu vào</h2>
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
                          Webcam
                        </button>
                      </div>
                    </div>

                    {scanTab === 'camera' ? (
                      <CameraScanner
                        loadedModel={loadedModel}
                        objectDetector={objectDetector}
                        detectorStatus={detectorStatus}
                        onPredictions={handlePredictions}
                        onScanComplete={(items) => savePredictionRecord(items, 'camera')}
                      />
                    ) : (
                      <ImageUploader
                        loadedModel={loadedModel}
                        objectDetector={objectDetector}
                        onPredictions={handlePredictions}
                        onScanComplete={(items) => savePredictionRecord(items, 'image')}
                      />
                    )}
                  </div>

                  {isInputLoading ? (
                    <div className="tr-input-loading-overlay" role="status" aria-live="polite">
                      <div className="tr-input-loading-pill">
                        <Loader2 size={20} className="tr-spin" aria-hidden="true" />
                        <div className="tr-input-loading-copy">
                          <span className="tr-input-loading-title">Đang load model...</span>
                          <span className="tr-input-loading-sub">{inputLoadingDetail}</span>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="span-6 tr-stage-col">
                <ResultPanel
                  predictions={predictions}
                  restoredFromCookie={restoredFromCookie}
                  savedNotice={savedNotice}
                  onSaveResult={() => savePredictionRecord(predictions, lastSource)}
                />
                <ScanHistory records={history} onClear={handleClearHistory} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter currentPage="scanner" />
    </>
  );
}
