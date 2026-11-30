import type { CSSProperties } from 'react';
import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  FolderUp,
  History,
  Leaf,
  Lightbulb,
  Link2,
  Play,
  Recycle,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Trash2,
} from 'lucide-react';

type DemoView = 'scan' | 'url' | 'files' | 'history';
type WasteGroupFilter = 'all' | 'recycle' | 'organic';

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
    binShort: 'Thu gom nguy hại · Đỏ',
    binFull: 'Thùng đỏ nguy hại',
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

export function HeroDemoWindow() {
  const [samples, setSamples] = useState<DemoSample[]>(INITIAL_SAMPLES);
  const [view, setView] = useState<DemoView>('scan');
  const [groupFilter, setGroupFilter] = useState<WasteGroupFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('pet');
  const [tmUrl, setTmUrl] = useState<string>(
    'https://teachablemachine.withgoogle.com/models/tachrac-5-lop/'
  );
  const [urlNotice, setUrlNotice] = useState<string | null>(null);
  const [checkedFiles, setCheckedFiles] = useState({
    model: true,
    metadata: true,
    weights: true,
  });
  const [history, setHistory] = useState<DemoLogEntry[]>([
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
  ]);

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
      return [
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

  const handleLoadUrlPreset = () => {
    const trimmed = tmUrl.trim();
    if (!trimmed.startsWith('http')) {
      setUrlNotice('Link cần bắt đầu bằng https://');
      return;
    }
    setUrlNotice('Đã nạp 5 lớp mẫu từ link');
    handleQuickScan();
  };

  const allFilesReady = checkedFiles.model && checkedFiles.metadata && checkedFiles.weights;

  const handleRunFilesSim = () => {
    if (!allFilesReady) return;
    handleQuickScan();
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
          <span>TachRac · Bản thử tương tác (224 × 224 px)</span>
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
              Trang quét
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'url'}
              className={`tr-win__navbtn ${view === 'url' ? 'is-on' : ''}`}
              onClick={() => setView('url')}
            >
              <Link2 size={14} aria-hidden="true" />
              Link TM
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'files'}
              className={`tr-win__navbtn ${view === 'files' ? 'is-on' : ''}`}
              onClick={() => setView('files')}
            >
              <FolderUp size={14} aria-hidden="true" />
              Tải 3 tệp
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

            {view === 'url' ? (
              <div className="tr-win__panel">
                <div className="tr-win__head">
                  <p className="tr-win__head-title">Thử link Teachable Machine</p>
                  <span className="tr-win__chip">Demo 5 lớp</span>
                </div>
                <label className="tr-win__field-label" htmlFor="hero-demo-tm-url">
                  URL model chia sẻ
                </label>
                <input
                  id="hero-demo-tm-url"
                  className="tr-win__input"
                  type="url"
                  value={tmUrl}
                  onChange={(e) => {
                    setTmUrl(e.target.value);
                    setUrlNotice(null);
                  }}
                />
                {urlNotice ? <p className="tr-win__sub">{urlNotice}</p> : null}
                <div className="tr-win__actions">
                  <button
                    type="button"
                    className="tr-win__pill tr-win__pill--btn"
                    onClick={handleLoadUrlPreset}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    Nạp & quét thử
                  </button>
                  <a className="tr-win__link" href="scanner.html">
                    Mở máy quét thật →
                  </a>
                </div>
              </div>
            ) : null}

            {view === 'files' ? (
              <div className="tr-win__panel">
                <div className="tr-win__head">
                  <p className="tr-win__head-title">Thử bộ 3 tệp TensorFlow.js</p>
                  <span className="tr-win__chip">0 MB tải lên</span>
                </div>
                <div className="tr-win__file-checks">
                  {(
                    [
                      ['model', 'model.json'],
                      ['metadata', 'metadata.json'],
                      ['weights', 'weights.bin'],
                    ] as const
                  ).map(([key, filename]) => {
                    const active = checkedFiles[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`tr-win__file-chip ${active ? 'is-on' : ''}`}
                        onClick={() =>
                          setCheckedFiles((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                      >
                        {active ? <Check size={12} aria-hidden="true" /> : null}
                        {filename}
                      </button>
                    );
                  })}
                </div>
                <p className="tr-win__sub">
                  {allFilesReady
                    ? 'Đủ 3 tệp hợp lệ — sẵn sàng chạy suy luận cục bộ.'
                    : 'Bật đủ cả 3 tệp để mô phỏng nạp model.'}
                </p>
                <div className="tr-win__actions">
                  <button
                    type="button"
                    className="tr-win__pill tr-win__pill--btn"
                    disabled={!allFilesReady}
                    onClick={handleRunFilesSim}
                  >
                    <Play size={11} aria-hidden="true" />
                    Chạy suy luận thử
                  </button>
                  <a className="tr-win__link" href="scanner.html">
                    Tải tệp của bạn →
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
                      onClick={() => setHistory([])}
                    >
                      <RotateCcw size={12} aria-hidden="true" />
                      Xóa
                    </button>
                  ) : null}
                </div>
                {history.length === 0 ? (
                  <p className="tr-win__sub">
                    Quay lại tab Trang quét và bấm vào một mẫu rác để ghi lịch sử thử.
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
