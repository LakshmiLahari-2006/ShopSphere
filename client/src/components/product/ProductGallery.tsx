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
  // Strictly ONLY real, distinct image URLs — never duplicate or crop the same photo into multiple tiles
  const uniqueImages = Array.from(new Set(images.filter(Boolean)));
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLightboxIdx(null);
    if (stripRef.current) {
      stripRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [uniqueImages.join("|")]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i === null ? 0 : (i + 1) % uniqueImages.length));
      if (e.key === "ArrowLeft") setLightboxIdx((i) => (i === null ? 0 : (i - 1 + uniqueImages.length) % uniqueImages.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, uniqueImages.length]);

  const scrollStrip = (dir: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.72), behavior: "smooth" });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    setZoomPos({
      x: Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100)),
    });
  };

  const isSingle = uniqueImages.length <= 1;

  return (
    <div className="space-y-3">
      {/* SINGLE REAL PHOTO: one clean, spacious, full-resolution image (no repeated crops) */}
      {isSingle ? (
        <button
          type="button"
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
          onClick={() => setLightboxIdx(0)}
          className="group relative w-full aspect-square max-h-[560px] bg-white border border-slate-200/80 rounded-3xl overflow-hidden flex items-center justify-center p-8 shadow-subtle hover:border-indigo-300 transition-colors cursor-zoom-in"
          aria-label={`Zoom ${productName}`}
        >
          <ImageWithFallback
            src={uniqueImages[0] || ""}
            alt={productName}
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
          <span className="absolute bottom-4 right-4 p-2.5 rounded-xl bg-slate-900/5 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 transition-colors">
            <ZoomIn className="w-4 h-4" />
          </span>
        </button>
      ) : (
        <>
          {/* MULTIPLE REAL UNIQUE PHOTOS — Desktop: clean 2-column side-by-side grid */}
          <div className="hidden md:grid grid-cols-2 gap-3">
            {uniqueImages.map((src, idx) => (
              <button
                key={src}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group relative aspect-square bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex items-center justify-center p-5 shadow-subtle hover:border-indigo-300 hover:shadow-md transition-all cursor-zoom-in"
                aria-label={`View ${productName} photo ${idx + 1}`}
              >
                <ImageWithFallback
                  src={src}
                  alt={`${productName} photo ${idx + 1}`}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                  fallbackText={productName}
                />
                <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-white/90 text-slate-600 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>

          {/* Mobile/Tablet: swipeable horizontal strip of real unique images */}
          <div className="relative md:hidden">
            <div
              ref={stripRef}
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
            >
              {uniqueImages.map((src, idx) => (
                <button
                  key={`mob-${src}`}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="w-[86%] sm:w-[48%] shrink-0 snap-center aspect-square bg-white border border-slate-200/80 rounded-2xl overflow-hidden p-5 flex items-center justify-center cursor-zoom-in"
                >
                  <ImageWithFallback
                    src={src}
                    alt={`${productName} photo ${idx + 1}`}
                    category={category}
                    subcategory={subcategory}
                    productName={productName}
                    fit="contain"
                    className="w-full h-full"
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollStrip(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 shadow-md border border-slate-200 flex items-center justify-center text-slate-700"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 shadow-md border border-slate-200 flex items-center justify-center text-slate-700"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-6 right-6 p-3 rounded-full bg-slate-800 hover:bg-slate-700 text-white"
            aria-label="Close fullscreen image"
          >
            <X className="w-6 h-6" />
          </button>

          {uniqueImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + uniqueImages.length) % uniqueImages.length);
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
                  setLightboxIdx((lightboxIdx + 1) % uniqueImages.length);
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
              src={uniqueImages[lightboxIdx]}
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
