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
      <div className="tr-control-block">
        <div className="tr-block-head">
          <h3 className="tr-block-title">4. Lịch sử phân loại rác</h3>
          <span className="t-label muted">0 lượt đã lưu</span>
        </div>
        <p className="t-body">
          Kết quả lưu trong trình duyệt (tối đa 50 lượt gần nhất) để thống kê nhanh tỷ lệ các loại rác.
        </p>
      </div>
    );
  }

  const summary = summarizeByCategory(records);
  const activeCounts = Object.entries(summary).filter(([, count]) => count > 0);

  return (
    <div className="tr-control-block">
      <div className="tr-block-head">
        <h3 className="tr-block-title">4. Lịch sử phân loại rác ({records.length})</h3>
        <button type="button" className="btn btn--secondary" onClick={onClear}>
          <Trash2 size={15} aria-hidden="true" />
          Xóa lịch sử
        </button>
      </div>

      <div className="tr-history-chips" aria-label="Thống kê theo loại rác">
        {activeCounts.map(([categoryId, count]) => {
          const guide = WASTE_GUIDES[categoryId as keyof typeof WASTE_GUIDES];
          return (
            <span key={categoryId} className="tr-label-chip">
              <span
                className="tr-bin-dot"
                style={{ backgroundColor: guide.binColor, marginRight: '6px' }}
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
