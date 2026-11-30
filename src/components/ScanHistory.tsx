import { Trash2 } from 'lucide-react';
import type { ScanRecord } from '../types/waste';
import { WASTE_GUIDES } from '../data/wasteGuides';
import { summarizeByCategory } from '../services/historyStorage';

interface ScanHistoryProps {
  records: ScanRecord[];
  onClear: () => void;
}

export function ScanHistory({ records, onClear }: ScanHistoryProps) {
  if (records.length === 0) {
    return (
      <div
        className="tr-control-block tr-surface-card"
        data-glow="edge-glow"
        data-glow-params='{"radius":20,"idle":0.25}'
        tabIndex={0}
      >
        <div className="tr-block-head">
          <h2 className="tr-block-title">Lịch sử</h2>
          <span className="tr-label-chip">Cookie · 0 lượt</span>
        </div>
        <p className="t-small muted">
          Kết quả và lịch sử quét được lưu tự động trong Cookie trình duyệt (30 ngày, 0 MB gửi máy chủ).
        </p>
      </div>
    );
  }

  const summary = summarizeByCategory(records);
  const activeCounts = Object.entries(summary).filter(([, count]) => count > 0);

  return (
    <div
      className="tr-control-block tr-surface-card"
      data-glow="edge-glow"
      data-glow-params='{"radius":20,"idle":0.25}'
      tabIndex={-1}
    >
      <div className="tr-block-head">
        <h2 className="tr-block-title">Lịch sử ({records.length})</h2>
        <button type="button" className="btn btn--secondary btn--sm" onClick={onClear}>
          <Trash2 size={15} aria-hidden="true" />
          Xóa
        </button>
      </div>

      <div className="tr-history-chips" aria-label="Thống kê theo loại rác">
        {activeCounts.map(([categoryId, count]) => {
          const guide = WASTE_GUIDES[categoryId as keyof typeof WASTE_GUIDES];
          return (
            <span key={categoryId} className="tr-label-chip">
              <img
                className="tr-chip-thumb"
                src={guide.thumb}
                alt=""
                width={20}
                height={20}
                loading="lazy"
                decoding="async"
              />
              <span
                className="tr-bin-dot"
                style={{ backgroundColor: guide.binColor }}
                aria-hidden="true"
              />
              {guide.labelVi}: {count}
            </span>
          );
        })}
      </div>

      <ul className="tr-history-list">
        {records.slice(0, 5).map((item) => {
          const time = new Date(item.timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          });
          return (
            <li key={item.id}>
              <span>
                <strong>{item.className}</strong>{' '}
                <span className="t-label muted">({item.source === 'camera' ? 'Webcam' : 'Ảnh'})</span>
              </span>
              <span className="mono t-label muted">
                {Math.round(item.probability * 100)}% · {time}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
