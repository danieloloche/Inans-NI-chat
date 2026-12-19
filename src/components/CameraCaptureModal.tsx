import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Camera, 
  CameraOff, 
  X, 
  RotateCcw, 
  Check, 
  SwitchCamera, 
  Upload, 
  Loader2
} from 'lucide-react';
import { FileAttachment } from '../types';
import { optimizeImageFile, optimizeCanvasSnapshot } from '../utils/imageOptimizer';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (attachment: FileAttachment) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [capturedBase64, setCapturedBase64] = useState<string | null>(null);
  const [capturedSize, setCapturedSize] = useState<number>(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);

  // Stop video stream cleanly
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Initialize camera stream with memory-safe dimensions
  const startCamera = useCallback(async (mode: 'user' | 'environment') => {
    setIsInitializing(true);
    setErrorMessage(null);
    stopStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage("Camera access is not supported by your browser or environment. You can use your device's native camera or photo library instead.");
      setIsInitializing(false);
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch((err) => {
            console.warn("Video play interrupted:", err);
          });
          setIsInitializing(false);
        };
      } else {
        setIsInitializing(false);
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      let msg = "Could not access camera. Please check camera permissions in your browser or use the native camera option.";
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = "Camera permission was denied. Please allow camera permissions in your browser settings, or use device photo capture.";
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = "No camera found on this device. You can upload an existing photo or document instead.";
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        msg = "The camera is currently in use by another application. Please close other camera apps and retry.";
      }
      setErrorMessage(msg);
      setIsInitializing(false);
    }
  }, [stopStream]);

  useEffect(() => {
    if (isOpen && !capturedPhotoUrl) {
      startCamera(facingMode);
    }
    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, capturedPhotoUrl, startCamera, stopStream]);

  // Handle shutter snap with memory-safe optimization
  const takeSnapshot = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Flip horizontally if front-facing selfie camera
    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, width, height);

    // Trigger visual shutter flash and haptics
    setIsShutterFlashing(true);
    setTimeout(() => setIsShutterFlashing(false), 180);
    if (window.navigator.vibrate) {
      window.navigator.vibrate(60);
    }

    // Memory-safe canvas optimization (scales down if needed, frees pixel buffer)
    const result = optimizeCanvasSnapshot(canvas, 'photo-capture.jpg', 1280, 0.85);
    setCapturedPhotoUrl(result.dataUrl);
    setCapturedBase64(result.base64Data);
    setCapturedSize(result.size);

    // Release canvas memory
    canvas.width = 0;
    canvas.height = 0;
    stopStream();
  };

  // Confirm photo and create attachment
  const confirmPhoto = () => {
    if (!capturedPhotoUrl || !capturedBase64) return;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `photo-capture-${timestamp}.jpg`;

    const attachment: FileAttachment = {
      id: `att-cam-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: filename,
      type: 'image/jpeg',
      size: capturedSize || Math.round((capturedBase64.length * 3) / 4),
      dataUrl: capturedPhotoUrl,
      base64Data: capturedBase64,
      status: 'uploaded',
    };

    onCapture(attachment);
    handleCloseModal();
  };

  // Retake photo
  const retakePhoto = () => {
    setCapturedPhotoUrl(null);
    setCapturedBase64(null);
    setCapturedSize(0);
    startCamera(facingMode);
  };

  // Flip camera
  const toggleFacingMode = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const handleCloseModal = () => {
    stopStream();
    setCapturedPhotoUrl(null);
    setCapturedBase64(null);
    setCapturedSize(0);
    setErrorMessage(null);
    setIsOptimizing(false);
    onClose();
  };

  // Memory-safe native mobile camera / gallery upload
  const handleNativeCameraChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsOptimizing(true);
    try {
      const optimized = await optimizeImageFile(file, file.name || `photo-${Date.now()}.jpg`, {
        maxDimension: 1280,
        quality: 0.82,
      });

      const attachment: FileAttachment = {
        id: `att-native-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: optimized.name,
        type: optimized.mimeType,
        size: optimized.size,
        dataUrl: optimized.dataUrl,
        base64Data: optimized.base64Data,
        status: 'uploaded',
      };

      onCapture(attachment);
      handleCloseModal();
    } catch (err) {
      console.error('Error optimizing native camera photo:', err);
      setErrorMessage("Could not process photo from device. Please try taking the photo directly with the inans camera viewfinder.");
    } finally {
      setIsOptimizing(false);
      if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <canvas ref={canvasRef} className="hidden" />
      {/* Hidden input for photo selection without forcing heavy external camera OS intent */}
      <input
        type="file"
        ref={nativeCameraInputRef}
        onChange={handleNativeCameraChange}
        accept="image/*"
        className="hidden"
      />

      <div className="relative w-full max-w-xl bg-stone-900 border border-stone-800 text-stone-100 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-800/80 bg-stone-900/90 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-600/90 text-white flex items-center justify-center shadow-xs">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-100">
                {capturedPhotoUrl ? 'Review Snapshot' : 'Camera Photo Capture'}
              </h3>
              <p className="text-[10px] text-stone-400 font-sans">
                {capturedPhotoUrl ? 'Confirm to attach to inans chat' : 'Position your subject in frame'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!capturedPhotoUrl && (
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="px-2.5 py-1 rounded-xl text-xs bg-stone-800 hover:bg-stone-700 text-stone-300 transition-colors flex items-center gap-1 cursor-pointer"
                title="Select photo from gallery"
              >
                <Upload className="w-3.5 h-3.5 text-orange-400" />
                <span className="hidden sm:inline text-[11px]">From Gallery</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCloseModal}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors cursor-pointer"
              title="Close camera"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewfinder / Preview Canvas Area */}
        <div className="relative flex-1 bg-black min-h-[300px] sm:min-h-[380px] flex items-center justify-center overflow-hidden">
          {/* Shutter flash animation overlay */}
          {isShutterFlashing && (
            <div className="absolute inset-0 bg-white z-30 pointer-events-none animate-out fade-out duration-200" />
          )}

          {/* Error Message Screen */}
          {errorMessage && !capturedPhotoUrl && (
            <div className="p-6 text-center max-w-sm flex flex-col items-center gap-3 z-20">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <CameraOff className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-stone-200">Camera Unavailable</h4>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed">{errorMessage}</p>
              </div>
              <div className="flex flex-col gap-2 w-full mt-2">
                <button
                  type="button"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose Photo from Gallery</span>
                </button>
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="w-full py-2 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Camera Connection</span>
                </button>
              </div>
            </div>
          )}

          {/* Loading Indicator */}
          {(isInitializing || isOptimizing) && !errorMessage && !capturedPhotoUrl && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-stone-950/90">
              <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              <span className="text-xs text-stone-400 font-medium">
                {isOptimizing ? 'Optimizing photo...' : 'Connecting to camera sensor...'}
              </span>
            </div>
          )}

          {/* Live Video Viewfinder */}
          {!capturedPhotoUrl && !errorMessage && (
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover max-h-[500px] ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />

              {/* Grid Guide Overlay */}
              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-20 border border-white/40">
                <div className="border-r border-b border-white/40" />
                <div className="border-r border-b border-white/40" />
                <div className="border-b border-white/40" />
                <div className="border-r border-b border-white/40" />
                <div className="border-r border-b border-white/40" />
                <div className="border-b border-white/40" />
                <div className="border-r border-white/40" />
                <div className="border-r border-white/40" />
                <div />
              </div>

              {/* Facing Mode Badge */}
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-mono text-stone-300 border border-white/10 flex items-center gap-1.5 pointer-events-none">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                <span>{facingMode === 'user' ? 'Front Camera' : 'Back Camera'}</span>
              </div>
            </div>
          )}

          {/* Snapshot Review Canvas */}
          {capturedPhotoUrl && (
            <div className="relative w-full h-full flex items-center justify-center p-2 bg-stone-950">
              <img
                src={capturedPhotoUrl}
                alt="Captured Snapshot"
                className="max-h-[480px] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
              />
              <div className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] text-emerald-400 font-bold border border-emerald-500/30 flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>Snapshot Captured</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-stone-900 border-t border-stone-800/80 flex items-center justify-between gap-3">
          {!capturedPhotoUrl ? (
            <>
              {/* Switch Camera Button */}
              <button
                type="button"
                onClick={toggleFacingMode}
                disabled={isInitializing || !!errorMessage}
                className="p-3 rounded-2xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-all disabled:opacity-30 cursor-pointer flex items-center gap-1.5 text-xs font-medium"
                title="Switch Front/Back Camera"
              >
                <SwitchCamera className="w-5 h-5 text-orange-400" />
                <span className="hidden sm:inline">Flip Camera</span>
              </button>

              {/* Shutter Button */}
              <div className="flex-1 flex justify-center">
                <button
                  type="button"
                  onClick={takeSnapshot}
                  disabled={isInitializing || !!errorMessage}
                  className="group relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-white hover:bg-orange-50 active:scale-95 transition-all shadow-xl flex items-center justify-center disabled:opacity-30 cursor-pointer border-4 border-stone-800 ring-2 ring-orange-500/80"
                  title="Take Photo"
                >
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-orange-600 group-hover:bg-orange-500 transition-colors flex items-center justify-center text-white shadow-inner">
                    <Camera className="w-6 h-6" />
                  </div>
                </button>
              </div>

              {/* Native App Trigger Button */}
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="p-3 rounded-2xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-xs font-medium"
                title="Device Native Photo Picker"
              >
                <Upload className="w-4 h-4 text-stone-400" />
                <span className="hidden sm:inline">Upload Photo</span>
              </button>
            </>
          ) : (
            <>
              {/* Retake Snapshot Button */}
              <button
                type="button"
                onClick={retakePhoto}
                className="py-2.5 px-4 rounded-2xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-4 h-4 text-orange-400" />
                <span>Retake</span>
              </button>

              {/* Confirm / Attach Snapshot Button */}
              <button
                type="button"
                onClick={confirmPhoto}
                className="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-orange-950/40"
              >
                <Check className="w-4 h-4" />
                <span>Attach to inans</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
