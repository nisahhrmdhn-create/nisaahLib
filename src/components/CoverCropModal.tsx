import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AppLanguage } from '../types/library';

interface CoverCropModalProps {
  language?: AppLanguage;
  variant?: 'cover' | 'avatar';
  imageSrc: string | null;
  fallbackBgColor?: string;
  onClose: () => void;
  onApply: (croppedDataUrl: string) => void;
}

export function CoverCropModal({
  language = 'id',
  variant = 'cover',
  imageSrc,
  fallbackBgColor = '#F5E4EA',
  onClose,
  onApply,
}: CoverCropModalProps) {
  const isAvatar = variant === 'avatar';
  const canvasWidth = isAvatar ? 320 : 360;
  const canvasHeight = isAvatar ? 320 : 480;
  const isEn = language === 'en';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Transform & Crop state
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [rotation, setRotation] = useState(0); // total degrees (-180..180 or any)
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Color adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);

  const resetAdjustments = useCallback(() => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setExportError(null);
  }, []);

  useEffect(() => {
    if (!imageSrc) {
      setLoadedImg(null);
      return;
    }

    resetAdjustments();
    setLoadError(null);
    const img = new Image();
    if (/^https?:\/\//i.test(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      setLoadedImg(img);
      setLoadError(null);
    };
    img.onerror = () => {
      setLoadedImg(null);
      setLoadError(
        isEn
          ? 'Could not load image into editor. If using an external link, try uploading a local image file.'
          : 'Gagal memuat gambar ke editor. Jika memakai URL eksternal, coba unggah file gambar langsung.'
      );
    };
    img.src = imageSrc;
  }, [imageSrc, isEn, resetAdjustments]);

  // Draw live preview onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.fillStyle = fallbackBgColor || '#F5E4EA';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const rad = (rotation * Math.PI) / 180;
    const absCos = Math.abs(Math.cos(rad));
    const absSin = Math.abs(Math.sin(rad));
    const effW =
      loadedImg.naturalWidth * absCos + loadedImg.naturalHeight * absSin;
    const effH =
      loadedImg.naturalWidth * absSin + loadedImg.naturalHeight * absCos;
    const baseScale = Math.max(canvasWidth / effW, canvasHeight / effH);

    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.translate(canvasWidth / 2 + offsetX, canvasHeight / 2 + offsetY);
    ctx.rotate(rad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.scale(baseScale * zoom, baseScale * zoom);
    ctx.drawImage(
      loadedImg,
      -loadedImg.naturalWidth / 2,
      -loadedImg.naturalHeight / 2
    );
    ctx.restore();
  }, [
    loadedImg,
    canvasWidth,
    canvasHeight,
    fallbackBgColor,
    zoom,
    offsetX,
    offsetY,
    rotation,
    flipH,
    flipV,
    brightness,
    contrast,
    saturation,
  ]);

  if (!imageSrc) return null;

  const handleFitEntireImage = () => {
    if (!loadedImg) return;
    const rad = (rotation * Math.PI) / 180;
    const absCos = Math.abs(Math.cos(rad));
    const absSin = Math.abs(Math.sin(rad));
    const effW =
      loadedImg.naturalWidth * absCos + loadedImg.naturalHeight * absSin;
    const effH =
      loadedImg.naturalWidth * absSin + loadedImg.naturalHeight * absCos;
    const coverScale = Math.max(canvasWidth / effW, canvasHeight / effH);
    const containScale = Math.min(canvasWidth / effW, canvasHeight / effH);
    const fitZoom = Number((containScale / coverScale).toFixed(2));
    setZoom(Math.max(0.5, Math.min(3, fitZoom)));
    setOffsetX(0);
    setOffsetY(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleFactor = canvasWidth / Math.max(1, rect.width);
    const dx = (e.clientX - dragStartRef.current.x) * scaleFactor;
    const dy = (e.clientY - dragStartRef.current.y) * scaleFactor;
    dragStartRef.current = { x: e.clientX, y: e.clientY };

    setOffsetX((prev) => Math.max(-420, Math.min(420, prev + dx)));
    setOffsetY((prev) => Math.max(-520, Math.min(520, prev + dy)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  };

  const handleApplyCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImg) return;
    setExportError(null);
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      onApply(dataUrl);
    } catch {
      setExportError(
        isEn
          ? 'External image URL blocks canvas export due to CORS. Please upload the image file from your device.'
          : 'URL gambar eksternal memblokir pemotongan karena kebijakan CORS. Unggah file gambar langsung dari perangkat Anda.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#2D2226]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={
        isAvatar
          ? isEn
            ? 'Adjust & Crop Profile Photo'
            : 'Atur & Potong Foto Profil'
          : isEn
            ? 'Adjust & Crop Cover'
            : 'Atur & Potong Cover Koleksi'
      }
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between sticky top-0 bg-[#FFFFFF] z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FAF2F4] text-[#7D3148] flex items-center justify-center">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#2D2226]">
                {isAvatar
                  ? isEn
                    ? 'Adjust & Crop Profile Photo'
                    : 'Atur, Crop & Sesuaikan Foto Profil'
                  : isEn
                    ? 'Adjust & Crop Collection Cover'
                    : 'Atur, Crop & Sesuaikan Cover'}
              </h2>
              <p className="text-xs text-[#6E5A62]">
                {isAvatar
                  ? isEn
                    ? 'Drag photo to center face, zoom to cut, rotate, or adjust brightness (1:1 avatar frame).'
                    : 'Geser foto untuk memposisikan wajah, zoom untuk memotong, putar, atau atur pencahayaan (1:1).'
                  : isEn
                    ? 'Drag the image to reposition, zoom to cut, rotate, or adjust lighting (3:4 cover frame).'
                    : 'Geser gambar untuk memposisikan, zoom untuk memotong (cut/crop), putar, atau atur pencahayaan.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Tutup'}
            className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Crop Viewport */}
          <div className="md:col-span-6 flex flex-col items-center space-y-3">
            <div
              className={`relative ${
                isAvatar
                  ? 'w-[250px] sm:w-[270px] aspect-square'
                  : 'w-[240px] sm:w-[270px] aspect-[3/4]'
              } rounded-2xl overflow-hidden border-2 border-[#B5536E] bg-[#FAF2F4] shadow-md select-none`}
            >
              {loadError ? (
                <div className="h-full w-full p-5 flex items-center justify-center text-center text-xs text-[#A62639]">
                  {loadError}
                </div>
              ) : (
                <>
                  <canvas
                    ref={canvasRef}
                    width={canvasWidth}
                    height={canvasHeight}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="w-full h-full touch-none cursor-grab active:cursor-grabbing block"
                  />

                  {/* Subtle Rule-of-Thirds Crop Guide Overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                  >
                    <div className="border-r border-b border-[#FFFFFF]/35" />
                    <div className="border-r border-b border-[#FFFFFF]/35" />
                    <div className="border-b border-[#FFFFFF]/35" />
                    <div className="border-r border-b border-[#FFFFFF]/35" />
                    <div className="border-r border-b border-[#FFFFFF]/35" />
                    <div className="border-b border-[#FFFFFF]/35" />
                    <div className="border-r border-[#FFFFFF]/35" />
                    <div className="border-r border-[#FFFFFF]/35" />
                    <div />
                  </div>

                  {isAvatar && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-[#FFFFFF]/80 shadow-[0_0_0_999px_rgba(45,34,38,0.18)]"
                    />
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#6E5A62]">
              <span className="inline-flex items-center gap-1">
                <Move className="w-3.5 h-3.5 text-[#B5536E]" />
                <span>
                  {isEn ? 'Drag image to pan' : 'Seret gambar untuk geser'}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="font-medium text-[#7D3148] hover:underline cursor-pointer"
              >
                {isEn ? 'Center' : 'Pusatkan'}
              </button>
            </div>
          </div>

          {/* Right: Cut, Rotate, Flip & Adjust Controls */}
          <div className="md:col-span-6 space-y-5">
            {/* Zoom / Cut Scale */}
            <div className="bg-[#FAF2F4] border border-[#EEDCE2] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#2D2226]">
                  {isEn ? 'Crop Zoom / Cut Scale' : 'Skala Potong (Zoom / Cut)'}
                </span>
                <span className="font-mono text-xs font-medium text-[#7D3148] tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))
                  }
                  aria-label="Zoom out"
                  className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#EEDCE2] text-[#6E5A62] hover:text-[#2D2226] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom crop cover"
                  className="flex-1 accent-[#B5536E] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))
                  }
                  aria-label="Zoom in"
                  className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#EEDCE2] text-[#6E5A62] hover:text-[#2D2226] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#783447] bg-[#FFFFFF] hover:bg-[#FDF9FA] border border-[#EEDCE2] rounded-lg cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>
                    {isAvatar
                      ? isEn
                        ? 'Fill Frame (1:1)'
                        : 'Isi Penuh (1:1)'
                      : isEn
                        ? 'Fill Frame (3:4)'
                        : 'Isi Penuh (3:4)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleFitEntireImage}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#6E5A62] bg-[#FFFFFF] hover:bg-[#FDF9FA] border border-[#EEDCE2] rounded-lg cursor-pointer"
                >
                  <span>{isEn ? 'Fit Whole Image' : 'Muat Gambar Utuh'}</span>
                </button>
              </div>
            </div>

            {/* Rotate & Flip */}
            <div className="bg-[#FAF2F4] border border-[#EEDCE2] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#2D2226]">
                  {isEn ? 'Rotate & Flip' : 'Putar & Balik Gambar'}
                </span>
                <span className="font-mono text-xs text-[#6E5A62] tabular-nums">
                  {rotation}°
                </span>
              </div>

              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                aria-label="Rotasi halus"
                className="w-full accent-[#B5536E] cursor-pointer"
              />

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRotation((r) => (((r - 90 + 180) % 360) + 360) % 360 - 180)
                  }
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium text-[#2D2226] bg-[#FFFFFF] hover:bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>-90°</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRotation((r) => (((r + 90 + 180) % 360) + 360) % 360 - 180)
                  }
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium text-[#2D2226] bg-[#FFFFFF] hover:bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>+90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  className={`inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium border rounded-xl cursor-pointer ${
                    flipH
                      ? 'bg-[#B5536E] text-[#FFFFFF] border-[#B5536E]'
                      : 'bg-[#FFFFFF] text-[#2D2226] border-[#EEDCE2] hover:bg-[#FDF9FA]'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Flip H' : 'Balik H'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((f) => !f)}
                  className={`inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium border rounded-xl cursor-pointer ${
                    flipV
                      ? 'bg-[#B5536E] text-[#FFFFFF] border-[#B5536E]'
                      : 'bg-[#FFFFFF] text-[#2D2226] border-[#EEDCE2] hover:bg-[#FDF9FA]'
                  }`}
                >
                  <FlipVertical2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Flip V' : 'Balik V'}</span>
                </button>
              </div>
            </div>

            {/* Tone Adjustments */}
            <div className="bg-[#FAF2F4] border border-[#EEDCE2] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D2226]">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#B5536E]" />
                  <span>
                    {isEn ? 'Light & Color Adjust' : 'Penyesuaian Warna & Cahaya'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={resetAdjustments}
                  className="text-[11px] font-medium text-[#7D3148] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between text-[#6E5A62] mb-1">
                    <span>{isEn ? 'Brightness' : 'Kecerahan'}</span>
                    <span className="font-mono tabular-nums">{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={140}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-[#B5536E] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[#6E5A62] mb-1">
                    <span>{isEn ? 'Contrast' : 'Kontras'}</span>
                    <span className="font-mono tabular-nums">{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={140}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-[#B5536E] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[#6E5A62] mb-1">
                    <span>{isEn ? 'Saturation' : 'Saturasi'}</span>
                    <span className="font-mono tabular-nums">{saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={160}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full accent-[#B5536E] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {exportError && (
              <p className="text-xs text-[#A62639] bg-[#FDE8EA] px-3.5 py-2.5 rounded-xl">
                {exportError}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#EEDCE2] flex items-center justify-end gap-3 bg-[#FFFFFF] sticky bottom-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
          >
            {isEn ? 'Cancel' : 'Batal'}
          </button>
          <button
            type="button"
            disabled={!loadedImg || Boolean(loadError)}
            onClick={handleApplyCrop}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] disabled:opacity-50 rounded-xl cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>
              {isAvatar
                ? isEn
                  ? 'Apply Profile Photo'
                  : 'Terapkan Foto Profil'
                : isEn
                  ? 'Apply Cover'
                  : 'Terapkan Hasil Crop'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
