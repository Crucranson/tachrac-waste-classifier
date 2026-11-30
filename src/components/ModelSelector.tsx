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
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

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
    <div className="tr-control-block tr-surface-card">
      <div className="tr-block-head">
        <h2 className="tr-block-title">Nguồn model</h2>
        <span className="tr-label-chip">
          {loadedModel.kind === 'demo'
            ? `Demo · ${loadedModel.labels.length} lớp`
            : `Model thật · ${loadedModel.labels.length} lớp`}
        </span>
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
          Demo
        </button>
        <button
          type="button"
          role="tab"
          className="tr-tab"
          aria-selected={tab === 'url'}
          onClick={() => setTab('url')}
        >
          <Link2 size={16} aria-hidden="true" />
          Link TM
        </button>
        <button
          type="button"
          role="tab"
          className="tr-tab"
          aria-selected={tab === 'files'}
          onClick={() => setTab('files')}
        >
          <Upload size={16} aria-hidden="true" />
          Tải 3 tệp
        </button>
      </div>

      {tab === 'url' ? (
        <form onSubmit={handleSubmitUrl} className="tr-url-row" noValidate>
          <div>
            <label className="tr-label" htmlFor="tm-url-input">
              Link Teachable Machine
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
            {loading ? 'Đang tải...' : 'Nạp'}
          </button>
        </form>
      ) : null}

      {tab === 'files' ? (
        <div className="stack-3">
          <div
            className={`tr-dropzone ${isDraggingFiles ? 'is-drag' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFiles(true);
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFiles(false);
              void handleFilePick(e.dataTransfer.files);
            }}
          >
            <label className="tr-label" htmlFor="tm-files-input">
              Kéo thả hoặc chọn 3 tệp TensorFlow.js
            </label>
            <input
              id="tm-files-input"
              className="tr-file-input"
              type="file"
              multiple
              accept=".json,.bin"
              onChange={(e) => void handleFilePick(e.target.files)}
            />
            <label htmlFor="tm-files-input" className="btn btn--primary">
              <Upload size={16} aria-hidden="true" />
              Chọn 3 tệp (.json, .bin)
            </label>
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
                className="btn btn--secondary"
                disabled={loading}
                onClick={() => void onLoadFiles(selectedFiles)}
              >
                {loading ? 'Đang nạp...' : 'Nạp các tệp đã chọn'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div id="tm-model-error" className="tr-error" role="alert">
          <AlertCircle size={16} className="tr-inline-icon" aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <div className="tr-labels-row" aria-label="Danh sách nhãn của model">
        {loadedModel.labels.map((label) => (
          <span key={label} className="tr-label-chip">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
