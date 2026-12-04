import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { ImageUp } from 'lucide-react';
import type { PredictionItem } from '../types/waste';
import { predictFromElement, type LoadedModel } from '../services/tmModel';
import {
  analyzeBottleMaterialCue,
  expandSquareCropRect,
  fuseDetectionsWithClassifier,
  getCocoLabelVi,
  selectPrimaryDetection,
  type LoadedObjectDetector,
} from '../services/objectDetector';

const SAMPLE_GROUPS = [
  {
    id: 'plastic',
    label: 'Chai nhựa',
    cover: 'demo/pet-bottle.jpg',
    samples: [{ label: 'Chai nhựa 1', src: 'demo/pet-bottle.jpg' }],
  },
  {
    id: 'paper',
    label: 'Bìa carton',
    cover: 'demo/cardboard-box.jpg',
    samples: [
      { label: 'Bìa carton 1', src: 'demo/cardboard-box.jpg' },
      { label: 'Bìa carton 2', src: 'demo/cardboard-box-2.jpg' },
      { label: 'Bìa carton 3', src: 'demo/cardboard-box-3.jpg' },
    ],
  },
  {
    id: 'glass',
    label: 'Thủy tinh',
    cover: 'demo/glass-jar.jpg',
    samples: [
      { label: 'Thủy tinh 1', src: 'demo/glass-jar.jpg' },
      { label: 'Thủy tinh 2', src: 'demo/glass-jar-2.jpg' },
      { label: 'Thủy tinh 3', src: 'demo/glass-jar-3.jpg' },
    ],
  },
  {
    id: 'metal',
    label: 'Vỏ lon',
    cover: 'demo/aluminum-can.jpg',
    samples: [
      { label: 'Vỏ lon 1', src: 'demo/aluminum-can.jpg' },
      { label: 'Vỏ lon 2', src: 'demo/aluminum-can-2.jpg' },
      { label: 'Vỏ lon 3', src: 'demo/aluminum-can-3.jpg' },
    ],
  },
  {
    id: 'organic',
    label: 'Hữu cơ',
    cover: 'demo/organic-fruit.jpg',
    samples: [
      { label: 'Hữu cơ 1', src: 'demo/organic-fruit.jpg' },
      { label: 'Hữu cơ 2', src: 'demo/organic-fruit-2.jpg' },
    ],
  },
  {
    id: 'battery',
    label: 'Pin',
    cover: 'demo/used-battery.jpg',
    samples: [
      { label: 'Pin 1', src: 'demo/used-battery.jpg' },
      { label: 'Pin 2', src: 'demo/used-battery-2.jpg' },
      { label: 'Pin 3', src: 'demo/used-battery-3.jpg' },
    ],
  },
  {
    id: 'background',
    label: 'Nền / Vật lạ',
    cover: 'demo/background-object.jpg',
    samples: [
      { label: 'Nền / Vật lạ 1', src: 'demo/background-object.jpg' },
      { label: 'Nền / Vật lạ 2', src: 'demo/background-object-2.jpg' },
      { label: 'Nền / Vật lạ 3', src: 'demo/background-object-3.jpg' },
    ],
  },
] as const;

type SampleGroupId = (typeof SAMPLE_GROUPS)[number]['id'];
const TOTAL_SAMPLES = SAMPLE_GROUPS.reduce((sum, group) => sum + group.samples.length, 0);

interface ImageUploaderProps {
  loadedModel: LoadedModel;
  objectDetector?: LoadedObjectDetector | null;
  onPredictions: (items: PredictionItem[], source: 'camera' | 'image') => void;
  onScanComplete?: (items: PredictionItem[]) => void;
}

export function ImageUploader({
  loadedModel,
  objectDetector = null,
  onPredictions,
  onScanComplete,
}: ImageUploaderProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const prevModelRef = useRef<LoadedModel>(loadedModel);
  const prevDetectorRef = useRef<LoadedObjectDetector | null>(objectDetector);
  const [activeGroupId, setActiveGroupId] = useState<SampleGroupId>(SAMPLE_GROUPS[0].id);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [detectedLabel, setDetectedLabel] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeGroup = SAMPLE_GROUPS.find((group) => group.id === activeGroupId) ?? SAMPLE_GROUPS[0];

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectedFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFileError('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
      return;
    }
    setFileError(null);
    setDetectedLabel(null);
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  };

  const handlePickSample = (sampleSrc: string) => {
    setFileError(null);
    setDetectedLabel(null);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return sampleSrc;
    });
  };

  const runPredictOnImage = useCallback(
    async (recordHistory: boolean) => {
      const img = imgRef.current;
      if (!img) return;
      try {
        let items: PredictionItem[];
        if (objectDetector && loadedModel.kind === 'tm') {
          const detections = await objectDetector.detect(img, 6, 0.22);
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const primary = selectPrimaryDetection(detections, w, h);
          if (primary) {
            const cropRect = expandSquareCropRect(primary.bbox, w, h);
            const rawItems = await predictFromElement(loadedModel, img, { cropRect });
            const bottleMaterialCue =
              primary.class.toLowerCase().trim() === 'bottle'
                ? analyzeBottleMaterialCue(img, cropRect)
                : undefined;
            items = fuseDetectionsWithClassifier(primary, rawItems, { bottleMaterialCue });
            setDetectedLabel(`${getCocoLabelVi(primary.class)} · ${Math.round(primary.score * 100)}%`);
          } else {
            setDetectedLabel(null);
            items = await predictFromElement(loadedModel, img);
          }
        } else {
          setDetectedLabel(null);
          items = await predictFromElement(loadedModel, img);
        }

        setFileError(null);
        onPredictions(items, 'image');
        if (recordHistory) {
          onScanComplete?.(items);
        }
      } catch (err) {
        console.error('[TachRac] Image prediction error:', err);
        setFileError('Không thể phân tích ảnh này. Vui lòng thử ảnh khác hoặc tải lại trang.');
      }
    },
    [loadedModel, objectDetector, onPredictions, onScanComplete]
  );

  useEffect(() => {
    const prevModel = prevModelRef.current;
    const prevDetector = prevDetectorRef.current;
    prevModelRef.current = loadedModel;
    prevDetectorRef.current = objectDetector;

    const modelReady = prevModel !== loadedModel && loadedModel.kind === 'tm';
    const detectorReady = prevDetector !== objectDetector && objectDetector !== null;

    if (
      (modelReady || detectorReady) &&
      previewUrl &&
      imgRef.current?.complete &&
      imgRef.current.naturalWidth > 0
    ) {
      void runPredictOnImage(false);
    }
  }, [loadedModel, objectDetector, previewUrl, runPredictOnImage]);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleSelectedFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="stack-3">
      <div
        className={`tr-dropzone ${isDragging ? 'is-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <label className="tr-label" htmlFor="waste-image-input">
          Kéo thả ảnh hoặc chọn từ thiết bị
        </label>
        <input
          id="waste-image-input"
          className="tr-file-input"
          type="file"
          accept="image/*"
          onChange={(e) => handleSelectedFile(e.target.files?.[0])}
        />
        <div className="btn-row">
          <label htmlFor="waste-image-input" className="btn btn--primary">
            <ImageUp size={16} aria-hidden="true" />
            Chọn ảnh
          </label>
        </div>
      </div>

      <div className="tr-sample-strip">
        <span className="t-label muted">
          Thử nhanh ảnh mẫu ({TOTAL_SAMPLES} ảnh · {SAMPLE_GROUPS.length} nhóm):
        </span>
        <div className="tr-labels-row" role="group" aria-label="Chọn nhóm ảnh mẫu">
          {SAMPLE_GROUPS.map((group) => {
            const isGroupActive = group.id === activeGroup.id;
            return (
              <button
                key={group.id}
                type="button"
                aria-pressed={isGroupActive}
                className={`tr-sample-btn ${isGroupActive ? 'is-selected' : ''}`}
                onClick={() => {
                  setActiveGroupId(group.id);
                  handlePickSample(group.samples[0].src);
                }}
              >
                <img
                  className="tr-chip-thumb"
                  src={group.cover}
                  alt=""
                  width={20}
                  height={20}
                  loading="lazy"
                  decoding="async"
                />
                <span>{group.label}</span>
                <span className="tr-sample-count">{group.samples.length}</span>
              </button>
            );
          })}
        </div>

        <div className="tr-sample-gallery" role="group" aria-label={`Ảnh mẫu nhóm ${activeGroup.label}`}>
          {activeGroup.samples.map((sample) => {
            const active = previewUrl === sample.src;
            return (
              <button
                key={sample.src}
                type="button"
                aria-pressed={active}
                className={`tr-sample-tile ${active ? 'is-selected' : ''}`}
                onClick={() => handlePickSample(sample.src)}
              >
                <img
                  src={sample.src}
                  alt={sample.label}
                  loading="lazy"
                  decoding="async"
                />
                <span className="tr-sample-tile-label">{sample.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {fileError ? (
        <div className="tr-error" role="alert">
          {fileError}
        </div>
      ) : null}

      {previewUrl ? (
        <div className="tr-video-wrap">
          <img
            ref={imgRef}
            className="tr-preview-img"
            src={previewUrl}
            alt="Ảnh rác cần phân loại"
            onLoad={() => void runPredictOnImage(true)}
          />
          {detectedLabel ? (
            <span className="tr-scan-hint">Đã khoanh vùng: {detectedLabel}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
