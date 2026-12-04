import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Aperture, Camera, CameraOff, RefreshCw } from 'lucide-react';
import type { PredictionItem } from '../types/waste';
import {
  createPredictionSmoother,
  predictFromElement,
  type LoadedModel,
} from '../services/tmModel';

interface CameraScannerProps {
  loadedModel: LoadedModel;
  onPredictions: (items: PredictionItem[], source: 'camera' | 'image') => void;
  onScanComplete?: (items: PredictionItem[]) => void;
  onStreamStateChange?: (active: boolean) => void;
}

const PREDICT_INTERVAL_MS = 200;

export function CameraScanner({
  loadedModel,
  onPredictions,
  onScanComplete,
  onStreamStateChange,
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const smootherRef = useRef(createPredictionSmoother(0.35));

  const [isActive, setIsActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isMirrored, setIsMirrored] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [predictError, setPredictError] = useState<string | null>(null);
  const [captureFlash, setCaptureFlash] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (flashTimerRef.current !== null) {
      clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    inFlightRef.current = false;
    smootherRef.current.reset();
    setCaptureFlash(false);
    setPredictError(null);
    setIsActive(false);
    onStreamStateChange?.(false);
  }, [onStreamStateChange]);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      setCameraError(null);
      setPredictError(null);
      smootherRef.current.reset();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Trình duyệt hiện tại không hỗ trợ truy cập camera. Hãy chuyển sang tab Tải ảnh.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        streamRef.current = stream;

        const actualFacing = stream.getVideoTracks()[0]?.getSettings?.().facingMode;
        setIsMirrored(actualFacing === 'user' || (actualFacing === undefined && mode === 'user'));

        setIsActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        onStreamStateChange?.(true);
      } catch (err) {
        stopCamera();
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError('Bạn chưa cấp quyền camera cho trang web. Hãy bật quyền camera hoặc dùng tab Tải ảnh.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('Không tìm thấy thiết bị camera trên máy này.');
        } else {
          setCameraError('Không thể khởi động camera. Hãy kiểm tra thiết bị hoặc dùng tab Tải ảnh.');
        }
      }
    },
    [onStreamStateChange, stopCamera]
  );

  useEffect(() => {
    if (!isActive) return;

    smootherRef.current.reset();
    let cancelled = false;
    const tick = (now: number) => {
      if (cancelled) return;
      const video = videoRef.current;
      if (
        video &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        !inFlightRef.current &&
        now - lastTickRef.current >= PREDICT_INTERVAL_MS
      ) {
        lastTickRef.current = now;
        inFlightRef.current = true;
        void predictFromElement(loadedModel, video, { flipped: isMirrored })
          .then((items) => {
            if (cancelled) return;
            setPredictError(null);
            const smoothed = smootherRef.current.update(items);
            onPredictions(smoothed, 'camera');
          })
          .catch((err) => {
            console.error('[TachRac] Webcam prediction error:', err);
            if (!cancelled) {
              setPredictError(
                'Không thể phân tích khung hình webcam. Hãy kiểm tra WebGL hoặc thử tải lại trang.'
              );
            }
          })
          .finally(() => {
            inFlightRef.current = false;
          });
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isActive, isMirrored, loadedModel, onPredictions]);

  useEffect(() => stopCamera, [stopCamera]);

  const handleToggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (isActive) {
      void startCamera(next);
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
      return;
    }
    if (inFlightRef.current) return;

    if (flashTimerRef.current !== null) {
      clearTimeout(flashTimerRef.current);
    }
    setCaptureFlash(true);
    flashTimerRef.current = setTimeout(() => {
      setCaptureFlash(false);
      flashTimerRef.current = null;
    }, 280);

    inFlightRef.current = true;
    try {
      const items = await predictFromElement(loadedModel, video, { flipped: isMirrored });
      setPredictError(null);
      smootherRef.current.reset();
      smootherRef.current.update(items);
      onPredictions(items, 'camera');
      onScanComplete?.(items);
    } catch (err) {
      console.error('[TachRac] Webcam capture prediction error:', err);
      setPredictError(
        'Không thể phân tích khung hình webcam. Hãy kiểm tra WebGL hoặc thử tải lại trang.'
      );
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <div className="stack-3">
      <div className={`tr-video-wrap ${isActive ? 'is-scanning' : ''}`}>
        <video
          ref={videoRef}
          muted
          playsInline
          className={isMirrored ? 'is-mirrored' : undefined}
        />
        {isActive ? (
          <>
            <div
              className={`tr-scan-reticle ${captureFlash ? 'is-flash' : ''}`}
              aria-hidden="true"
            >
              <div className="tr-scan-beam" />
            </div>
            <span className="tr-scan-badge">
              <span className="tr-live-dot" aria-hidden="true" />
              Đang quét trực tiếp
            </span>
            <span className="tr-scan-hint">Đặt 1 món rác vào khung vuông</span>
          </>
        ) : (
          <div className="tr-empty-box">
            <Camera size={26} aria-hidden="true" />
            <p className="t-small">Nhấn Bật webcam để quét trực tiếp.</p>
          </div>
        )}
      </div>

      {isActive && loadedModel.kind === 'demo' ? (
        <div className="tr-warn" role="status">
          <AlertTriangle size={16} className="tr-inline-icon" aria-hidden="true" />
          Đang chạy chế độ Demo dự phòng — kết quả webcam hiện chưa phải từ AI thật.
        </div>
      ) : null}

      {cameraError ? (
        <div className="tr-error" role="alert">
          {cameraError}
        </div>
      ) : null}

      {predictError ? (
        <div className="tr-error" role="alert">
          {predictError}
        </div>
      ) : null}

      <div className="btn-row">
        {!isActive ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => void startCamera(facingMode)}
          >
            <Camera size={16} aria-hidden="true" />
            Bật webcam
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void handleCaptureFrame()}
            >
              <Aperture size={16} aria-hidden="true" />
              Chụp &amp; lưu
            </button>
            <button type="button" className="btn btn--secondary" onClick={stopCamera}>
              <CameraOff size={16} aria-hidden="true" />
              Tắt webcam
            </button>
          </>
        )}

        <button
          type="button"
          className="btn btn--secondary"
          onClick={handleToggleFacing}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Đổi camera ({facingMode === 'environment' ? 'Sau' : 'Trước'})
        </button>
      </div>
    </div>
  );
}
