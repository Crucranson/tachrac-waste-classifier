import { resolveWasteGuide } from '../data/wasteGuides';
import type { LoadedModel } from '../services/tmModel';

interface BuiltinModelCardProps {
  loadedModel: LoadedModel;
  loading: boolean;
}

export function BuiltinModelCard({ loadedModel, loading }: BuiltinModelCardProps) {
  return (
    <div
      className="tr-control-block tr-surface-card"
      data-glow="edge-glow"
      data-glow-params='{"radius":20,"idle":0.25}'
      tabIndex={0}
    >
      <div className="tr-block-head">
        <h2 className="tr-block-title">Mô hình AI tích hợp sẵn</h2>
        <span className="tr-label-chip">
          <span
            className={`tr-bin-dot tr-status-dot ${loading ? 'is-loading' : ''}`}
            aria-hidden="true"
          />
          {loading ? 'Đang khởi tạo AI...' : `Sẵn sàng · ${loadedModel.labels.length} nhóm`}
        </span>
      </div>

      <p className="t-small muted">
        Mô hình phân loại 7 nhóm (6 loại rác và Nền / Vật lạ) do nhóm huấn luyện và tích hợp sẵn trên web — mở trang là quét ngay.
      </p>

      <div className="tr-labels-row" aria-label="Danh sách nhóm rác được nhận diện">
        {loadedModel.labels.map((label) => {
          const guide = resolveWasteGuide(label);
          return (
            <span key={label} className="tr-label-chip">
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
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
