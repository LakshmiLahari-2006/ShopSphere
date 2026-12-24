import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, Share2, Check, X } from "lucide-react";
import { ImageWithFallback } from "../common/ImageWithFallback";
import { Product } from "../../types";

interface ProductGalleryProps {
  images: string[];
  productName: string;
  category?: string;
  subcategory?: string;
  product?: Product;
  selectedColor?: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  productName,
  category,
  subcategory,
}) => {
  // Strictly unique real image URLs only (never fake crops or borrowed photos)
  const uniqueImages = Array.from(new Set(images.filter(Boolean)));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    setSelectedIdx(0);
    setLightboxOpen(false);
  }, [uniqueImages.join("|")]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && uniqueImages.length > 1) {
        setSelectedIdx((i) => (i + 1) % uniqueImages.length);
      }
      if (e.key === "ArrowLeft" && uniqueImages.length > 1) {
        setSelectedIdx((i) => (i - 1 + uniqueImages.length) % uniqueImages.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, uniqueImages.length]);

  const activeImage = uniqueImages[selectedIdx] || uniqueImages[0] || "";

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: productName, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // ignore clipboard denial
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    setZoomPos({
      x: Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100)),
    });
  };

  const goPrev = () => setSelectedIdx((i) => (i - 1 + uniqueImages.length) % uniqueImages.length);
  const goNext = () => setSelectedIdx((i) => (i + 1) % uniqueImages.length);

  return (
    <div className="space-y-3.5">
      {/* Main Clean Image Viewer (matching modern marketplace layout) */}
      <div className="relative bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-subtle group">
        <div
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
          onClick={() => setLightboxOpen(true)}
          className="w-full aspect-square max-h-[540px] flex items-center justify-center p-6 sm:p-8 cursor-zoom-in overflow-hidden"
        >
          <ImageWithFallback
            src={activeImage}
            alt={`${productName} photo ${selectedIdx + 1}`}
            category={category}
            subcategory={subcategory}
            productName={productName}
            fit="contain"
            className={`w-full h-full transition-transform duration-200 ${
              isHovering ? "scale-125" : "scale-100"
            }`}
            style={
              isHovering ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined
            }
            fallbackText={productName}
          />
        </div>

        {/* Top-right Share icon */}
        <button
          type="button"
          onClick={handleShare}
          className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-md border border-slate-200/80 flex items-center justify-center text-slate-700 hover:text-indigo-600 transition-colors"
          title={copied ? "Link copied!" : "Share product"}
          aria-label="Share product"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
        </button>

        {/* Bottom-left Zoom icon */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="absolute bottom-3.5 left-3.5 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-md border border-slate-200/80 flex items-center justify-center text-slate-700 hover:text-indigo-600 transition-colors"
          title="Open fullscreen zoom"
          aria-label="Open fullscreen zoom"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* Left / Right arrows when product has multiple real images */}
        {uniqueImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Horizontal Scrollable Thumbnail Row Underneath (shown whenever 2+ genuinely distinct photos exist) */}
      {uniqueImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {uniqueImages.map((src, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-20 h-20 shrink-0 rounded-2xl bg-white border-2 overflow-hidden p-1.5 transition-all ${
                  active
                    ? "border-indigo-600 ring-2 ring-indigo-200 shadow-sm"
                    : "border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100"
                }`}
                aria-label={`View image ${idx + 1} of ${uniqueImages.length}`}
              >
                <ImageWithFallback
                  src={src}
                  alt={`${productName} thumbnail ${idx + 1}`}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className="w-full h-full"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-6 right-6 p-3 rounded-full bg-slate-800 hover:bg-slate-700 text-white"
            aria-label="Close fullscreen zoom"
          >
            <X className="w-6 h-6" />
          </button>

          {uniqueImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="absolute left-5 p-3 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="absolute right-5 p-3 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] flex items-center justify-center rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ImageWithFallback
              src={activeImage}
              alt={productName}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="contain"
              className="max-w-full max-h-[78vh]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
