import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ImageUp, Play } from 'lucide-react';
import type { PredictionItem } from '../types/waste';
import { predictFromElement, type LoadedModel } from '../services/tmModel';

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
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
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
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  };

  const runPredictOnImage = async () => {
    const img = imgRef.current;
    if (!img) return;
    const items = await predictFromElement(loadedModel, img);
    onPredictions(items, 'image');
    onScanComplete?.(items);
  };

  const handleRunDemoCheck = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 224;
    canvas.height = 224;
    const items = await predictFromElement(loadedModel, canvas);
    onPredictions(items, 'image');
    onScanComplete?.(items);
  };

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
        <label className="tr-label" htmlFor="waste-image-input" style={{ marginBottom: 0 }}>
          Kéo thả ảnh rác vào đây hoặc chọn từ thiết bị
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
            Chọn ảnh rác
          </label>
          {loadedModel.kind === 'demo' ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => void handleRunDemoCheck()}
            >
              <Play size={16} aria-hidden="true" />
              Chạy thử phân loại
            </button>
          ) : null}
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
