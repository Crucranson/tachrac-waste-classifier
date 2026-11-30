import { AlertTriangle, BookmarkPlus, CheckCircle2 } from 'lucide-react';
import type { PredictionItem } from '../types/waste';
import { resolveWasteGuide } from '../data/wasteGuides';

interface ResultPanelProps {
  predictions: PredictionItem[];
  isDemo: boolean;
  onSaveResult?: () => void;
  savedNotice?: string | null;
}

export function ResultPanel({
  predictions,
  isDemo,
  onSaveResult,
  savedNotice,
}: ResultPanelProps) {
  if (predictions.length === 0) {
    return (
      <div className="tr-control-block">
        <h3 className="tr-block-title">3. Kết quả phân loại rác</h3>
        <p className="t-body">
          Chọn một bức ảnh rác hoặc bật webcam bên trái để xem nhãn dự đoán, tỷ lệ tin cậy và hướng dẫn bỏ đúng thùng.
        </p>
      </div>
    );
  }

  const top = predictions[0];
  const confidencePct = Math.round(top.probability * 100);
  const isLowConfidence = top.probability < 0.6;
  const guide = resolveWasteGuide(top.className);

  return (
    <div className="tr-control-block tr-result-card">
      <div className="tr-result-top">
        <div>
          <p className="t-label muted">
            {isDemo ? 'Dự đoán thử (Chế độ Demo)' : 'Dự đoán từ model'}
          </p>
          <h3 className="tr-block-title" style={{ marginTop: '4px' }}>
            {top.className} — {confidencePct}%
          </h3>
        </div>
        <span className="tr-bin-badge">
          <span
            className="tr-bin-dot"
            style={{ backgroundColor: guide.binColor }}
            aria-hidden="true"
          />
          {guide.binName}
        </span>
      </div>

      {isLowConfidence ? (
        <div className="tr-warn" role="status">
          <AlertTriangle
            size={16}
            style={{ display: 'inline', verticalAlign: '-3px', marginRight: '6px' }}
            aria-hidden="true"
          />
          Độ tin cậy thấp ({confidencePct}%) — thử đưa vật thể lại gần hơn hoặc đặt ở nơi đủ sáng.
        </div>
      ) : null}

      <div className="stack-2">
        <p className="t-label muted">Hướng dẫn xử lý ({guide.labelVi})</p>
        <ul className="tr-guide-list">
          {guide.instructions.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
        <p className="t-body">{guide.tip}</p>
      </div>

      <div className="tr-bars" aria-label="Xác suất từng nhãn">
        {predictions.map((item, index) => {
          const pct = Math.round(item.probability * 100);
          const scale = Math.max(0, Math.min(1, item.probability));
          return (
            <div key={item.className} className="tr-bar-item">
              <div className="tr-bar-meta">
                <span>{item.className}</span>
                <span className="mono">{pct}%</span>
              </div>
              <div className="tr-bar-track">
                <div
                  className={`tr-bar-fill ${index === 0 ? 'tr-bar-fill--top' : ''}`}
                  style={{ transform: `scaleX(${scale})` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {onSaveResult ? (
        <div className="tr-block-head">
          <button type="button" className="btn btn--secondary" onClick={onSaveResult}>
            <BookmarkPlus size={16} aria-hidden="true" />
            Lưu kết quả phân loại
          </button>
          {savedNotice ? (
            <span className="t-small tr-saved-notice">
              <CheckCircle2
                size={15}
                style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }}
                aria-hidden="true"
              />
              {savedNotice}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
