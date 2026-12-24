import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, X } from "lucide-react";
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
  const safeImages = images.filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveIndex(0);
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [images]);

  const scrollToSlide = (idx: number) => {
    if (!safeImages.length) return;
    const bounded = (idx + safeImages.length) % safeImages.length;
    setActiveIndex(bounded);
    const el = scrollerRef.current;
    if (el) {
      el.scrollTo({ left: el.clientWidth * bounded, behavior: "smooth" });
    }
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < safeImages.length) {
      setActiveIndex(nextIdx);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    setZoomPos({
      x: Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100)),
    });
  };

  const currentImage = safeImages[activeIndex] || safeImages[0] || "";

  return (
    <div className="space-y-3">
      {/* Clean Side-by-Side Horizontally Scrollable Real Photo Strip */}
      <div className="relative bg-white border border-slate-200/80 rounded-2xl overflow-hidden group shadow-subtle">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
        >
          {(safeImages.length > 0 ? safeImages : [""]).map((img, idx) => (
            <div
              key={`${img}-${idx}`}
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
              onClick={() => setIsZoomOpen(true)}
              className="w-full shrink-0 snap-center aspect-square bg-slate-50 flex items-center justify-center p-6 cursor-zoom-in overflow-hidden"
            >
              <ImageWithFallback
                src={img}
                alt={`${productName} photo ${idx + 1}`}
                category={category}
                subcategory={subcategory}
                productName={productName}
                fit="contain"
                className={`w-full h-full transition-transform duration-200 ${
                  isHovering && activeIndex === idx ? "scale-125" : "scale-100"
                }`}
                style={
                  isHovering && activeIndex === idx
                    ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` }
                    : undefined
                }
                fallbackText={productName}
              />
            </div>
          ))}
        </div>

        {/* Left / Right arrows when product has multiple real images */}
        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/70 text-white text-[11px] font-semibold">
              {activeIndex + 1} / {safeImages.length}
            </span>
          </>
        )}

        {/* Zoom Icon */}
        <button
          type="button"
          onClick={() => setIsZoomOpen(true)}
          className="absolute bottom-3 right-3 p-2 rounded-xl bg-white/90 hover:bg-white shadow-sm border border-slate-200/80 text-slate-600 hover:text-indigo-600 transition-colors"
          title="Zoom photo"
          aria-label="Zoom photo"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>

      {/* Horizontal Scrollable Thumbnail Row */}
      {safeImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {safeImages.map((img, idx) => (
            <button
              key={`thumb-${img}-${idx}`}
              type="button"
              onClick={() => scrollToSlide(idx)}
              className={`w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 bg-slate-50 p-1 transition-all ${
                activeIndex === idx
                  ? "border-indigo-600 ring-2 ring-indigo-200"
                  : "border-slate-200 hover:border-slate-400 opacity-75 hover:opacity-100"
              }`}
              aria-label={`Show image ${idx + 1}`}
            >
              <ImageWithFallback
                src={img}
                alt={`${productName} thumbnail ${idx + 1}`}
                category={category}
                subcategory={subcategory}
                productName={productName}
                fit="contain"
                className="w-full h-full"
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            className="absolute top-6 right-6 p-3 rounded-full bg-slate-800 hover:bg-slate-700 text-white"
            aria-label="Close fullscreen image"
          >
            <X className="w-6 h-6" />
          </button>

          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  scrollToSlide(activeIndex - 1);
                }}
                className="absolute left-5 p-3 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white"
                aria-label="Previous fullscreen image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  scrollToSlide(activeIndex + 1);
                }}
                className="absolute right-5 p-3 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white"
                aria-label="Next fullscreen image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <ImageWithFallback
              src={currentImage}
              alt={productName}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="contain"
              className="max-w-full max-h-[82vh] rounded-2xl bg-white p-4 shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
