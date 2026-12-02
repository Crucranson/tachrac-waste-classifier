import type { CSSProperties } from 'react';
import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  History,
  Leaf,
  Lightbulb,
  Play,
  Recycle,
  RotateCcw,
  ScanSearch,
  Trash2,
} from 'lucide-react';
import { WASTE_GUIDE_LIST } from '../data/wasteGuides';
import {
  DEMO_HISTORY_COOKIE_NAME,
  deleteCookieValue,
  loadRawCookieJson,
  saveRawCookieJson,
} from '../services/historyStorage';

type DemoView = 'scan' | 'bins' | 'tips' | 'history';
type WasteGroupFilter = 'all' | 'recycle' | 'organic';

const SCAN_TIPS = [
  'Khoảng cách chuẩn 20–40 cm',
  'Mỗi lần 1 vật thể giữa khung',
  'Ánh sáng đều, tránh ngược sáng',
] as const;

interface DemoSample {
  id: string;
  label: string;
  binShort: string;
  binFull: string;
  dotColor: string;
  thumb: string;
  confidence: number;
  latencyMs: number;
  status: string;
  warn?: boolean;
  group: 'recycle' | 'organic' | 'other';
  action: string;
}

const INITIAL_SAMPLES: DemoSample[] = [
  {
    id: 'pet',
    label: 'Chai nhựa PET',
    binShort: 'Thùng tái chế · Xanh dương',
    binFull: 'Thùng xanh dương',
    dotColor: '#3b82f6',
    thumb: 'demo/pet-bottle.svg',
    confidence: 94,
    latencyMs: 250,
    status: 'Đoán chuẩn',
    group: 'recycle',
    action: 'Đổ hết nước, bóp dẹt',
  },
  {
    id: 'organic',
    label: 'Vỏ trái cây hữu cơ',
    binShort: 'Thùng hữu cơ · Xanh lá',
    binFull: 'Thùng xanh lá',
    dotColor: '#22c55e',
    thumb: 'demo/organic-fruit.svg',
    confidence: 89,
    latencyMs: 195,
    status: 'Đoán chuẩn',
    group: 'organic',
    action: 'Tách túi nilon trước khi bỏ',
  },
  {
    id: 'carton',
    label: 'Bìa carton gấp phẳng',
    binShort: 'Thùng giấy · Vàng nhạt',
    binFull: 'Thùng vàng nhạt',
    dotColor: '#eab308',
    thumb: 'demo/cardboard-box.svg',
    confidence: 91,
    latencyMs: 215,
    status: 'Đoán chuẩn',
    group: 'recycle',
    action: 'Gấp gọn, giữ khô ráo',
  },
  {
    id: 'battery',
    label: 'Pin tiểu cũ',
    binShort: 'Điểm thu gom pin · Đỏ',
    binFull: 'Điểm thu gom pin (Đỏ)',
    dotColor: '#ef4444',
    thumb: 'demo/used-battery.svg',
    confidence: 54,
    latencyMs: 290,
    status: 'Thiếu sáng',
    warn: true,
    group: 'other',
    action: 'Dán băng dính 2 cực pin',
  },
  {
    id: 'can',
    label: 'Vỏ lon nhôm',
    binShort: 'Thùng kim loại · Xám bạc',
    binFull: 'Thùng xám bạc',
    dotColor: '#64748b',
    thumb: 'demo/aluminum-can.svg',
    confidence: 87,
    latencyMs: 185,
    status: 'Đoán chuẩn',
    group: 'recycle',
    action: 'Tráng sạch phần nước ngọt',
  },
  {
    id: 'background',
    label: 'Nền / Vật lạ',
    binShort: 'Không phân loại · Trung tính',
    binFull: 'Nền / Vật lạ (Đặt lại rác)',
    dotColor: '#71717a',
    thumb: 'demo/background-object.svg',
    confidence: 92,
    latencyMs: 180,
    status: 'Không có rác',
    group: 'other',
    action: 'Đưa 1 món rác vào giữa khung',
  },
];

interface DemoLogEntry {
  id: string;
  sampleId: string;
  label: string;
  confidence: number;
  binFull: string;
  dotColor: string;
  thumb: string;
  time: string;
}

const DEFAULT_DEMO_HISTORY: DemoLogEntry[] = [
  {
    id: 'init-1',
    sampleId: 'pet',
    label: 'Chai nhựa PET',
    confidence: 94,
    binFull: 'Thùng xanh dương',
    dotColor: '#3b82f6',
    thumb: 'demo/pet-bottle.svg',
    time: 'Vừa xong',
  },
];

function loadInitialDemoHistory(): DemoLogEntry[] {
  const saved = loadRawCookieJson<DemoLogEntry[]>(DEMO_HISTORY_COOKIE_NAME);
  if (!Array.isArray(saved)) return DEFAULT_DEMO_HISTORY;
  const valid = saved.filter(
    (entry): entry is DemoLogEntry =>
      typeof entry === 'object' &&
      entry !== null &&
      typeof entry.id === 'string' &&
      typeof entry.sampleId === 'string' &&
      typeof entry.label === 'string' &&
      typeof entry.confidence === 'number'
  );
  return valid;
}

export function HeroDemoWindow() {
  const [samples, setSamples] = useState<DemoSample[]>(INITIAL_SAMPLES);
  const [view, setView] = useState<DemoView>('scan');
  const [groupFilter, setGroupFilter] = useState<WasteGroupFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('pet');
  const [history, setHistory] = useState<DemoLogEntry[]>(loadInitialDemoHistory);

  const selected = samples.find((item) => item.id === selectedId) ?? samples[0];

  const visibleSamples =
    groupFilter === 'all'
      ? samples
      : samples.filter((item) => item.group === groupFilter);

  const selectAndRecord = (sample: DemoSample) => {
    setSelectedId(sample.id);
    setView('scan');
    setHistory((prev) => {
      const now = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const next = [
        {
          id: `${sample.id}-${Date.now()}`,
          sampleId: sample.id,
          label: sample.label,
          confidence: sample.confidence,
          binFull: sample.binFull,
          dotColor: sample.dotColor,
          thumb: sample.thumb,
          time: now,
        },
        ...prev.filter((entry) => entry.sampleId !== sample.id).slice(0, 4),
      ];
      saveRawCookieJson(DEMO_HISTORY_COOKIE_NAME, next);
      return next;
    });
  };

  const handleQuickScan = () => {
    const pool = visibleSamples.length > 0 ? visibleSamples : samples;
    const currentIndex = pool.findIndex((item) => item.id === selected.id);
    const nextItem = pool[(currentIndex + 1) % pool.length];
    const jitter = Math.floor(Math.random() * 5) - 2; // -2..+2% realistic variance
    const nextConf = Math.max(48, Math.min(98, nextItem.confidence + jitter));
    const nextStatus = nextConf < 60 ? 'Thiếu sáng' : 'Đoán chuẩn';

    const updated: DemoSample = {
      ...nextItem,
      confidence: nextConf,
      status: nextStatus,
      warn: nextConf < 60,
      latencyMs: 170 + Math.floor(Math.random() * 110),
    };

    setSamples((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    selectAndRecord(updated);
  };

  const toggleGroup = (group: 'recycle' | 'organic') => {
    setView('scan');
    setGroupFilter((prev) => {
      const next = prev === group ? 'all' : group;
      const matching = next === 'all' ? samples : samples.filter((s) => s.group === next);
      if (matching.length > 0 && !matching.some((m) => m.id === selectedId)) {
        setSelectedId(matching[0].id);
      }
      return next;
    });
  };

  return (
    <div
      className="hero__art span-6 start-7"
      data-moment="cursor-spotlight"
      data-moment-opts='{"rest":[0.72,0.28],"radius":420}'
      role="region"
      aria-label="Bản demo tương tác phân loại rác TachRac"
    >
      <div
        className="frame__fx"
        data-fx="grain-gradient"
        data-fx-seed="7"
        aria-hidden="true"
      />

      <div className="ly-piece ly-piece--main tr-win">
        <div className="tr-win__bar">
          <span className="tr-win__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>TachRac · AI tích hợp sẵn (224 × 224 px)</span>
        </div>

        <div className="tr-win__body">
          <div className="tr-win__side" role="tablist" aria-label="Chế độ trong bản demo">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'scan' && groupFilter === 'all'}
              className={`tr-win__navbtn ${view === 'scan' && groupFilter === 'all' ? 'is-on' : ''}`}
              onClick={() => {
                setView('scan');
                setGroupFilter('all');
              }}
            >
              <ScanSearch size={14} aria-hidden="true" />
              Quét mẫu
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'bins'}
              className={`tr-win__navbtn ${view === 'bins' ? 'is-on' : ''}`}
              onClick={() => setView('bins')}
            >
              <Trash2 size={14} aria-hidden="true" />
              7 phân loại
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'tips'}
              className={`tr-win__navbtn ${view === 'tips' ? 'is-on' : ''}`}
              onClick={() => setView('tips')}
            >
              <Camera size={14} aria-hidden="true" />
              Mẹo đặt rác
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'history'}
              className={`tr-win__navbtn ${view === 'history' ? 'is-on' : ''}`}
              onClick={() => setView('history')}
            >
              <History size={14} aria-hidden="true" />
              Lịch sử
            </button>

            <span className="tr-win__side-label">Lọc nhóm</span>
            <button
              type="button"
              aria-pressed={groupFilter === 'recycle'}
              className={`tr-win__navbtn ${view === 'scan' && groupFilter === 'recycle' ? 'is-on' : ''}`}
              onClick={() => toggleGroup('recycle')}
            >
              <Recycle size={14} aria-hidden="true" />
              Tái chế
            </button>
            <button
              type="button"
              aria-pressed={groupFilter === 'organic'}
              className={`tr-win__navbtn ${view === 'scan' && groupFilter === 'organic' ? 'is-on' : ''}`}
              onClick={() => toggleGroup('organic')}
            >
              <Leaf size={14} aria-hidden="true" />
              Hữu cơ
            </button>
          </div>

          <div className="tr-win__main">
            {view === 'scan' ? (
              <>
                <div className="tr-win__head">
                  <p className="tr-win__head-title">
                    {groupFilter === 'all'
                      ? 'Bấm dòng để thử AI'
                      : groupFilter === 'recycle'
                        ? 'Nhóm tái chế'
                        : 'Nhóm hữu cơ'}
                  </p>
                  <button
                    type="button"
                    className="tr-win__pill tr-win__pill--btn"
                    onClick={handleQuickScan}
                  >
                    <Play size={11} aria-hidden="true" />
                    Thử quét
                  </button>
                </div>

                <div className="tr-win__rows">
                  {visibleSamples.map((item) => {
                    const isSelected = item.id === selected.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`tr-win__row tr-win__row--btn ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => selectAndRecord(item)}
                      >
                        <span
                          className="tr-win__thumb-wrap"
                          style={{ '--tr-dot': item.dotColor } as CSSProperties}
                        >
                          <img
                            className="tr-win__thumb"
                            src={item.thumb}
                            alt=""
                            width={34}
                            height={34}
                            loading="eager"
                            decoding="async"
                          />
                          <span
                            className="tr-win__thumb-dot"
                            style={{ background: item.dotColor }}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="tr-win__item">
                          <b>{item.label}</b>
                          <small>{item.binShort}</small>
                          <span className="tr-win__meter" aria-hidden="true">
                            <i
                              style={{
                                transform: `scaleX(${item.confidence / 100})`,
                                background: item.dotColor,
                              }}
                            />
                          </span>
                        </span>
                        <span className="tr-win__num">{item.confidence}%</span>
                        <span className={`tr-win__chip ${item.warn ? 'tr-win__chip--warn' : ''}`}>
                          {item.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            {view === 'bins' ? (
              <div className="tr-win__panel">
                <div className="tr-win__head">
                  <p className="tr-win__head-title">7 nhóm phân loại tích hợp</p>
                  <span className="tr-win__chip">Sẵn sàng</span>
                </div>
                <div className="tr-win__bins">
                  {WASTE_GUIDE_LIST.map((bin) => (
                    <div key={bin.categoryId} className="tr-win__bin-row">
                      <img
                        className="tr-win__bin-thumb"
                        src={bin.thumb}
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="tr-win__bin-name">{bin.labelVi}</span>
                      <span className="tr-win__chip">
                        <span
                          className="tr-win__bin-dot"
                          style={{ backgroundColor: bin.binColor }}
                          aria-hidden="true"
                        />
                        {bin.binName.split(' (')[0]}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="tr-win__actions">
                  <a className="tr-win__link" href="scanner.html">
                    Mở máy quét →
                  </a>
                </div>
              </div>
            ) : null}

            {view === 'tips' ? (
              <div className="tr-win__panel">
                <div className="tr-win__head">
                  <p className="tr-win__head-title">Mẹo quét AI chính xác</p>
                  <span className="tr-win__chip">20–40 cm</span>
                </div>
                <ul className="tr-win__tips">
                  {SCAN_TIPS.map((tip) => (
                    <li key={tip} className="tr-win__tip-item">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
                <p className="tr-win__sub">
                  Mô hình phân loại 7 nhóm (6 loại rác và Nền / Vật lạ) đã tích hợp sẵn ngay trên trình duyệt.
                </p>
                <div className="tr-win__actions">
                  <a className="tr-win__link" href="guide.html">
                    Xem video hướng dẫn →
                  </a>
                </div>
              </div>
            ) : null}

            {view === 'history' ? (
              <div className="tr-win__panel">
                <div className="tr-win__head">
                  <p className="tr-win__head-title">Lịch sử tương tác ({history.length})</p>
                  {history.length > 0 ? (
                    <button
                      type="button"
                      className="tr-win__link-btn"
                      onClick={() => {
                        deleteCookieValue(DEMO_HISTORY_COOKIE_NAME);
                        setHistory([]);
                      }}
                    >
                      <RotateCcw size={12} aria-hidden="true" />
                      Xóa
                    </button>
                  ) : null}
                </div>
                {history.length === 0 ? (
                  <p className="tr-win__sub">
                    Quay lại tab Quét mẫu và bấm vào một mẫu rác để ghi lịch sử thử.
                  </p>
                ) : (
                  <div className="tr-win__rows">
                    {history.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        className="tr-win__row tr-win__row--btn"
                        onClick={() => {
                          setSelectedId(entry.sampleId);
                          setView('scan');
                        }}
                      >
                        <span
                          className="tr-win__thumb-wrap"
                          style={{ '--tr-dot': entry.dotColor } as CSSProperties}
                        >
                          <img
                            className="tr-win__thumb"
                            src={entry.thumb}
                            alt=""
                            width={34}
                            height={34}
                            loading="lazy"
                            decoding="async"
                          />
                          <span
                            className="tr-win__thumb-dot"
                            style={{ background: entry.dotColor }}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="tr-win__item">
                          <b>{entry.label}</b>
                          <small>{entry.binFull}</small>
                        </span>
                        <span className="tr-win__num">{entry.confidence}%</span>
                        <span className="tr-win__chip">{entry.time}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="ly-piece ly-piece--note tr-note" aria-live="polite">
        <div className="tr-note__top">
          <div className="tr-note__preview">
            <img
              className="tr-note__thumb"
              src={selected.thumb}
              alt={selected.label}
              width={40}
              height={40}
              loading="eager"
              decoding="async"
            />
            <div>
              <p className="tr-note__title">Lớp AI dự đoán</p>
              <span className="tr-note__sub">Mẫu: {selected.label}</span>
            </div>
          </div>
          <span className={`tr-win__chip ${selected.warn ? 'tr-win__chip--warn' : ''}`}>
            {selected.latencyMs} ms
          </span>
        </div>
        <div className="tr-note__line">
          <span className="tr-note__icon" aria-hidden="true">
            <CheckCircle2 size={12} />
          </span>
          <span>
            Nhãn khớp: <b>{selected.label} ({selected.confidence}%)</b>
          </span>
        </div>
        <div className="tr-note__line">
          <span
            className="tr-note__icon tr-note__icon--bin"
            style={{ background: `${selected.dotColor}20`, color: selected.dotColor }}
            aria-hidden="true"
          >
            <Trash2 size={12} />
          </span>
          <span>
            Gợi ý: <b>{selected.binFull}</b>
          </span>
        </div>
        <div className="tr-note__line">
          <span className="tr-note__icon" aria-hidden="true">
            <Lightbulb size={12} />
          </span>
          <span>
            Mẹo: <b>{selected.action}</b>
          </span>
        </div>
      </div>
    </div>
  );
}
