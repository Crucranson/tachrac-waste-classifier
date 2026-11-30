import { useState, type FormEvent } from 'react';
import { Link2, Upload, Sparkles, Check, AlertCircle } from 'lucide-react';
import type { ModelMode } from '../types/waste';
import type { LoadedModel } from '../services/tmModel';

const LAST_URL_KEY = 'tachrac-last-url-v1';

interface ModelSelectorProps {
  activeMode: ModelMode;
  loadedModel: LoadedModel;
  loading: boolean;
  error: string | null;
  onLoadUrl: (url: string) => Promise<boolean>;
  onLoadFiles: (files: File[]) => Promise<boolean>;
  onUseDemo: () => void;
}

function getSavedUrl(): string {
  try {
    return window.localStorage.getItem(LAST_URL_KEY) ?? '';
  } catch {
    return '';
  }
}

export function ModelSelector({
  activeMode,
  loadedModel,
  loading,
  error,
  onLoadUrl,
  onLoadFiles,
  onUseDemo,
}: ModelSelectorProps) {
  const [tab, setTab] = useState<ModelMode>(activeMode);
  const [urlInput, setUrlInput] = useState<string>(getSavedUrl);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleSubmitUrl = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onLoadUrl(urlInput);
    if (ok) {
      try {
        window.localStorage.setItem(LAST_URL_KEY, urlInput.trim());
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleFilePick = async (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files);
    setSelectedFiles(list);
    if (list.length >= 3) {
      await onLoadFiles(list);
    }
  };

  const hasModelJson = selectedFiles.some((f) => f.name.toLowerCase() === 'model.json');
  const hasMetadataJson = selectedFiles.some((f) => f.name.toLowerCase() === 'metadata.json');
  const hasWeightsBin = selectedFiles.some((f) => f.name.toLowerCase() === 'weights.bin');

  return (
    <div className="tr-panel">
      <div className="tr-panel__head">
        <div>
          <h3 className="tr-panel__title">1. Nguồn model Teachable Machine</h3>
          <p className="t-small muted">
            {loadedModel.kind === 'demo'
              ? 'Đang chạy Chế độ Demo với 5 lớp rác phổ biến'
              : `Đã nạp model thật (${loadedModel.labels.length} nhãn)`}
          </p>
        </div>

        <div className="tr-tabs" role="tablist" aria-label="Chọn nguồn model">
          <button
            type="button"
            role="tab"
            className="tr-tab"
            aria-selected={tab === 'demo'}
            onClick={() => {
              setTab('demo');
              onUseDemo();
            }}
          >
            <Sparkles size={16} aria-hidden="true" />
            Chế độ Demo
          </button>
          <button
            type="button"
            role="tab"
            className="tr-tab"
            aria-selected={tab === 'url'}
            onClick={() => setTab('url')}
          >
            <Link2 size={16} aria-hidden="true" />
            Dán link TM
          </button>
          <button
            type="button"
            role="tab"
            className="tr-tab"
            aria-selected={tab === 'files'}
            onClick={() => setTab('files')}
          >
            <Upload size={16} aria-hidden="true" />
            Tải 3 tệp model
          </button>
        </div>
      </div>

      {tab === 'url' ? (
        <form onSubmit={handleSubmitUrl} className="tr-url-row" noValidate>
          <div>
            <label className="tr-label" htmlFor="tm-url-input">
              Đường dẫn chia sẻ từ Teachable Machine
            </label>
            <input
              id="tm-url-input"
              className="tr-input"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://teachablemachine.withgoogle.com/models/..."
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'tm-model-error' : undefined}
            />
          </div>
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải model'}
          </button>
        </form>
      ) : null}

      {tab === 'files' ? (
        <div className="stack-3">
          <div>
            <label className="tr-label" htmlFor="tm-files-input">
              Chọn đồng thời 3 tệp xuất từ Teachable Machine (TensorFlow.js)
            </label>
            <input
              id="tm-files-input"
              className="tr-input"
              style={{ paddingTop: '9px' }}
              type="file"
              multiple
              accept=".json,.bin"
              onChange={(e) => void handleFilePick(e.target.files)}
            />
          </div>

          <div className="tr-checklist" aria-label="Kiểm tra tệp bắt buộc">
            <span className={`tr-check-chip ${hasModelJson ? 'is-ok' : ''}`}>
              {hasModelJson ? <Check size={14} aria-hidden="true" /> : null}
              model.json
            </span>
            <span className={`tr-check-chip ${hasMetadataJson ? 'is-ok' : ''}`}>
              {hasMetadataJson ? <Check size={14} aria-hidden="true" /> : null}
              metadata.json
            </span>
            <span className={`tr-check-chip ${hasWeightsBin ? 'is-ok' : ''}`}>
              {hasWeightsBin ? <Check size={14} aria-hidden="true" /> : null}
              weights.bin
            </span>
          </div>

          {selectedFiles.length > 0 && selectedFiles.length < 3 ? (
            <div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={loading}
                onClick={() => void onLoadFiles(selectedFiles)}
              >
                {loading ? 'Đang nạp...' : 'Nạp các tệp đã chọn'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === 'demo' ? (
        <p className="t-small muted">
          Bạn chưa cần huấn luyện model vẫn có thể quét camera hoặc tải ảnh rác lên để kiểm tra toàn bộ quy trình phân loại và hướng dẫn bỏ thùng.
        </p>
      ) : null}

      {error ? (
        <div id="tm-model-error" className="tr-error" role="alert">
          <AlertCircle size={16} style={{ display: 'inline', verticalAlign: '-3px', marginRight: '6px' }} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <div className="tr-labels-row" aria-label="Danh sách nhãn của model">
        <span className="t-label muted">Nhãn nhận diện:</span>
        {loadedModel.labels.map((label) => (
          <span key={label} className="tr-label-chip">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
