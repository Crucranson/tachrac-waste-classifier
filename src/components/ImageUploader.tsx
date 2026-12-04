import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { ImageUp } from 'lucide-react';
import type { PredictionItem } from '../types/waste';
import { predictFromElement, type LoadedModel } from '../services/tmModel';

const SAMPLE_IMAGES = [
  { label: 'Chai nhựa', src: 'demo/pet-bottle.jpg' },
  { label: 'Bìa carton', src: 'demo/cardboard-box.jpg' },
  { label: 'Lọ thủy tinh', src: 'demo/glass-jar.jpg' },
  { label: 'Vỏ lon', src: 'demo/aluminum-can.jpg' },
  { label: 'Hữu cơ', src: 'demo/organic-fruit.jpg' },
  { label: 'Pin', src: 'demo/used-battery.jpg' },
  { label: 'Nền / Vật lạ', src: 'demo/background-object.jpg' },
] as const;

interface ImageUploaderProps {
  loadedModel: LoadedModel;
  onPredictions: (items: PredictionItem[], source: 'camera' | 'image') => void;
  onScanComplete?: (items: PredictionItem[]) => void;
}

export function ImageUploader({
  loadedModel,
  onPredictions,
  onScanComplete,
}: ImageUploaderProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const prevModelRef = useRef<LoadedModel>(loadedModel);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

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
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  };

  const handlePickSample = (sampleSrc: string) => {
    setFileError(null);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return sampleSrc;
    });
  };

  const runPredictOnImage = useCallback(async () => {
    const img = imgRef.current;
    if (!img) return;
    try {
      const items = await predictFromElement(loadedModel, img);
      setFileError(null);
      onPredictions(items, 'image');
      onScanComplete?.(items);
    } catch (err) {
      console.error('[TachRac] Image prediction error:', err);
      setFileError('Không thể phân tích ảnh này. Vui lòng thử ảnh khác hoặc tải lại trang.');
    }
  }, [loadedModel, onPredictions, onScanComplete]);

  useEffect(() => {
    const prevModel = prevModelRef.current;
    prevModelRef.current = loadedModel;
    if (
      prevModel !== loadedModel &&
      loadedModel.kind === 'tm' &&
      previewUrl &&
      imgRef.current?.complete &&
      imgRef.current.naturalWidth > 0
    ) {
      void runPredictOnImage();
    }
  }, [loadedModel, previewUrl, runPredictOnImage]);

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
        <span className="t-label muted">Thử nhanh ảnh mẫu:</span>
        <div className="tr-labels-row" role="group" aria-label="Ảnh mẫu để thử quét nhanh">
          {SAMPLE_IMAGES.map((sample) => {
            const active = previewUrl === sample.src;
            return (
              <button
                key={sample.src}
                type="button"
                aria-pressed={active}
                className={`tr-sample-btn ${active ? 'is-selected' : ''}`}
                onClick={() => handlePickSample(sample.src)}
              >
                <img
                  className="tr-chip-thumb"
                  src={sample.src}
                  alt=""
                  width={20}
                  height={20}
                  loading="lazy"
                  decoding="async"
                />
                {sample.label}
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
            onLoad={() => void runPredictOnImage()}
          />
        </div>
      ) : null}
    </div>
  );
}
