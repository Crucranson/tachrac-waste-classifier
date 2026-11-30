import { useCallback, useEffect, useState } from 'react';
import { Camera, Image as ImageIcon, ArrowLeft } from 'lucide-react';
import type { ModelMode, PredictionItem, ScanRecord } from '../types/waste';
import { resolveWasteGuide } from '../data/wasteGuides';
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
                <ModelSelector
                  activeMode={activeMode}
                  loadedModel={loadedModel}
                  loading={modelLoading}
                  error={modelError}
                  onLoadUrl={handleLoadUrl}
                  onLoadFiles={handleLoadFiles}
                  onUseDemo={handleUseDemo}
                />

                <div className="tr-control-block tr-surface-card">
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

              <div className="span-6 tr-stage-col">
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
      </main>

      <SiteFooter currentPage="scanner" />
    </>
  );
}
