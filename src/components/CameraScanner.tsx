import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, RefreshCw } from 'lucide-react';
import type { PredictionItem } from '../types/waste';
import { predictFromElement, type LoadedModel } from '../services/tmModel';

interface CameraScannerProps {
  loadedModel: LoadedModel;
  onPredictions: (items: PredictionItem[], source: 'camera' | 'image') => void;
  onStreamStateChange?: (active: boolean) => void;
}

const PREDICT_INTERVAL_MS = 250;

export function CameraScanner({
  loadedModel,
  onPredictions,
  onStreamStateChange,
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const [isActive, setIsActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    inFlightRef.current = false;
    setIsActive(false);
    onStreamStateChange?.(false);
  }, [onStreamStateChange]);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Trình duyệt hiện tại không hỗ trợ truy cập camera. Hãy chuyển sang tab Tải ảnh.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setIsActive(true);
        onStreamStateChange?.(true);
      } catch (err) {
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

    let cancelled = false;
    const tick = (now: number) => {
      if (cancelled) return;
      const video = videoRef.current;
      if (
        video &&
        video.readyState >= 2 &&
        !inFlightRef.current &&
        now - lastTickRef.current >= PREDICT_INTERVAL_MS
      ) {
        lastTickRef.current = now;
        inFlightRef.current = true;
        void predictFromElement(loadedModel, video)
          .then((items) => {
            if (!cancelled) onPredictions(items, 'camera');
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
  }, [isActive, loadedModel, onPredictions]);

  useEffect(() => stopCamera, [stopCamera]);

  const handleToggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (isActive) {
      void startCamera(next);
    }
  };

  return (
    <div className="stack-3">
      <div className={`tr-video-wrap ${isActive ? 'is-scanning' : ''}`}>
        <video
          ref={videoRef}
          muted
          playsInline
          style={{ display: isActive ? 'block' : 'none' }}
        />
        {isActive ? (
          <>
            <div className="tr-scan-reticle" aria-hidden="true">
              <div className="tr-scan-beam" />
            </div>
            <span className="tr-scan-badge">
              <span className="tr-live-dot" aria-hidden="true" />
              Đang quét trực tiếp
            </span>
          </>
        ) : (
          <div className="tr-empty-box">
            <Camera size={28} aria-hidden="true" />
            <p className="t-small">Nhấn Bật webcam để quét rác theo thời gian thực ngay trên trình duyệt.</p>
          </div>
        )}
      </div>

      {cameraError ? (
        <div className="tr-error" role="alert">
          {cameraError}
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
          <button type="button" className="btn btn--secondary" onClick={stopCamera}>
            <CameraOff size={16} aria-hidden="true" />
            Tắt webcam
          </button>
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
