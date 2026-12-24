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

interface GalleryFrame {
  src: string;
  scale?: number;
  origin?: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  productName,
  category,
  subcategory,
}) => {
  const uniqueSources = Array.from(new Set(images.filter(Boolean)));
  const primary = uniqueSources[0] || "";

  // Real multi-angle photos if available; otherwise 4 clean visual camera crops of the product's own unique photo (zero text overlays, zero borrowed images!)
  const frames: GalleryFrame[] =
    uniqueSources.length >= 2
      ? uniqueSources.map((src) => ({ src, scale: 1, origin: "50% 50%" }))
      : [
          { src: primary, scale: 1, origin: "50% 50%" },
          { src: primary, scale: 1.45, origin: "50% 25%" },
          { src: primary, scale: 1.65, origin: "50% 50%" },
          { src: primary, scale: 1.45, origin: "50% 78%" },
        ];

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLightboxIdx(null);
    if (stripRef.current) {
      stripRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [primary]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i === null ? 0 : (i + 1) % frames.length));
      if (e.key === "ArrowLeft") setLightboxIdx((i) => (i === null ? 0 : (i - 1 + frames.length) % frames.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, frames.length]);

  const scrollStrip = (dir: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.72), behavior: "smooth" });
  };

  return (
    <div className="space-y-3">
      {/* Desktop: Clean 2-Column Side-by-Side Photo Grid (Myntra/Zara style) */}
      <div className="hidden md:grid grid-cols-2 gap-3">
        {frames.slice(0, 4).map((frame, idx) => (
          <button
            key={`${frame.src}-${idx}`}
            type="button"
            onClick={() => setLightboxIdx(idx)}
            className="group relative aspect-square bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden hover:border-indigo-300 hover:shadow-md transition-all cursor-zoom-in"
            aria-label={`View ${productName} photo ${idx + 1}`}
          >
            <div className="w-full h-full overflow-hidden flex items-center justify-center p-4">
              <ImageWithFallback
                src={frame.src}
                alt={`${productName} photo ${idx + 1}`}
                category={category}
                subcategory={subcategory}
                productName={productName}
                fit="contain"
                className="w-full h-full transition-transform duration-300 group-hover:scale-110"
                style={
                  frame.scale && frame.scale > 1
                    ? { transform: `scale(${frame.scale})`, transformOrigin: frame.origin }
                    : undefined
                }
                fallbackText={productName}
              />
            </div>

            <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-white/90 text-slate-600 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-3.5 h-3.5" />
            </span>
          </button>
        ))}
      </div>

      {/* Extra Horizontal Scrollable Strip if 5+ real images OR Mobile/Tablet side-by-side carousel */}
      <div className="relative md:hidden">
        <div
          ref={stripRef}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
        >
          {frames.map((frame, idx) => (
            <button
              key={`mob-${frame.src}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="w-[82%] sm:w-[48%] shrink-0 snap-center aspect-square bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden p-4 flex items-center justify-center cursor-zoom-in"
            >
              <ImageWithFallback
                src={frame.src}
                alt={`${productName} photo ${idx + 1}`}
                category={category}
                subcategory={subcategory}
                productName={productName}
                fit="contain"
                className="w-full h-full"
                style={
                  frame.scale && frame.scale > 1
                    ? { transform: `scale(${frame.scale})`, transformOrigin: frame.origin }
                    : undefined
                }
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollStrip(-1)}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 shadow-md border border-slate-200 flex items-center justify-center text-slate-700"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => scrollStrip(1)}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 shadow-md border border-slate-200 flex items-center justify-center text-slate-700"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Horizontal extra row on desktop only if product has 5+ unique real images */}
      {frames.length > 4 && (
        <div className="hidden md:flex gap-3 overflow-x-auto pb-1 no-scrollbar">
          {frames.slice(4).map((frame, idx) => (
            <button
              key={`extra-${frame.src}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx + 4)}
              className="w-40 aspect-square shrink-0 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden p-3 cursor-zoom-in hover:border-indigo-300"
            >
              <ImageWithFallback
                src={frame.src}
                alt={`${productName} photo ${idx + 5}`}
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

          {frames.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + frames.length) % frames.length);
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
                  setLightboxIdx((lightboxIdx + 1) % frames.length);
                }}
                className="absolute right-5 p-3 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] flex items-center justify-center overflow-hidden rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ImageWithFallback
              src={frames[lightboxIdx].src}
              alt={productName}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="contain"
              className="max-w-full max-h-[78vh]"
              style={
                frames[lightboxIdx].scale && frames[lightboxIdx].scale! > 1
                  ? {
                      transform: `scale(${frames[lightboxIdx].scale})`,
                      transformOrigin: frames[lightboxIdx].origin,
                    }
                  : undefined
              }
            />
          </div>
        </div>
      )}
    </div>
  );
};
