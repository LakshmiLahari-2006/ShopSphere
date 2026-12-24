import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
  Play,
  Pause,
  RotateCw,
  Sparkles,
  Box,
  Camera,
  Plus,
  Zap,
  Layers,
  Wrench,
  FileText,
  FlipHorizontal2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { ImageWithFallback } from "../common/ImageWithFallback";
import { Product } from "../../types";
import { getLiveDemoConfig } from "../../utils/liveProductDemo";
import { getProductCraftDetails } from "../../utils/productCraftDetails";

interface ProductGalleryProps {
  images: string[];
  productName: string;
  category?: string;
  subcategory?: string;
  product?: Product;
  selectedColor?: string;
}

type GalleryView = "front" | "back" | "structure" | "made" | "details" | "live" | "360";

const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111827",
  "midnight black": "#0f172a",
  white: "#f8fafc",
  silver: "#cbd5e1",
  "space grey": "#475569",
  grey: "#64748b",
  gray: "#64748b",
  blue: "#2563eb",
  navy: "#1e3a8a",
  red: "#dc2626",
  green: "#059669",
  gold: "#d97706",
  amber: "#f59e0b",
  pink: "#ec4899",
  purple: "#7c3aed",
  walnut: "#5c4033",
  oak: "#c29b61",
};

function resolveColorHex(colorName?: string): string | null {
  if (!colorName) return null;
  const lower = colorName.toLowerCase().trim();
  if (COLOR_HEX_MAP[lower]) return COLOR_HEX_MAP[lower];
  const hit = Object.entries(COLOR_HEX_MAP).find(([k]) => lower.includes(k));
  return hit ? hit[1] : "#6366f1";
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  productName,
  category,
  subcategory,
  product,
  selectedColor,
}) => {
  const [view, setView] = useState<GalleryView>("front");
  const [selectedRealIdx, setSelectedRealIdx] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

  // Live Demo states
  const [demoStep, setDemoStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isEffectActive, setIsEffectActive] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);

  // 360° Interactive Tilt states
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const dragStartRef = useRef({ x: 0, y: 0, tiltX: 0, tiltY: 0 });

  useEffect(() => {
    setSelectedRealIdx(0);
    setView("front");
  }, [product?.id]);

  const safeImages = images.length > 0 ? images : [""];
  const primaryImage = safeImages[0];
  const activeRealImage = safeImages[selectedRealIdx] || primaryImage;
  const hasRealBackAngle = safeImages.length > 1;
  const backImage = hasRealBackAngle ? safeImages[1] : primaryImage;

  const demoConfig = getLiveDemoConfig(product || { category, subcategory, name: productName });
  const craft = getProductCraftDetails(product || { category, subcategory, name: productName });
  const colorHex = resolveColorHex(selectedColor);

  useEffect(() => {
    if (view !== "live" || !isPlaying) return;
    const timer = setInterval(() => {
      setDemoStep((prev) => (prev + 1) % demoConfig.steps.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [view, isPlaying, demoConfig.steps.length]);

  useEffect(() => {
    if (view !== "360" || !autoSpin || isDragging) return;
    let raf = 0;
    let angle = 0;
    const tick = () => {
      angle += 0.025;
      setTilt({ x: Math.sin(angle * 0.7) * 6, y: Math.sin(angle) * 20 });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view, autoSpin, isDragging]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    setZoomPosition({
      x: Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100)),
    });
  };

  const handleDragStart = (clientX: number, clientY: number) => {
    setAutoSpin(false);
    setIsDragging(true);
    dragStartRef.current = { x: clientX, y: clientY, tiltX: tilt.x, tiltY: tilt.y };
  };

  const handleDragMove = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    const dx = clientX - dragStartRef.current.x;
    const dy = clientY - dragStartRef.current.y;
    setTilt({
      x: Math.max(-22, Math.min(22, dragStartRef.current.tiltX - dy * 0.25)),
      y: Math.max(-35, Math.min(35, dragStartRef.current.tiltY + dx * 0.35)),
    });
  };

  const currentStep = demoConfig.steps[demoStep] || demoConfig.steps[0];

  const topTabs: { id: GalleryView; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: "front", label: "Front", icon: Camera },
    { id: "back", label: hasRealBackAngle ? "Angle 2" : "Back View", icon: FlipHorizontal2 },
    { id: "structure", label: "Structure", icon: Layers },
    { id: "made", label: "How Made", icon: Wrench },
    { id: "details", label: "Details", icon: FileText },
    { id: "live", label: "Live", icon: Play, badge: "LIVE" },
    { id: "360", label: "360°", icon: Box },
  ];

  return (
    <div className="space-y-3">
      {/* Top 7-Mode Switcher */}
      <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 overflow-x-auto no-scrollbar">
        {topTabs.map((tab) => {
          const Icon = tab.icon;
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setView(tab.id);
                setActiveHotspot(null);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition-all whitespace-nowrap shrink-0 ${
                active
                  ? tab.id === "live"
                    ? "bg-slate-900 text-white shadow-md"
                    : "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <Icon className={`w-3 h-3 ${tab.id === "live" && active ? "text-rose-400 fill-rose-400" : ""}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Gallery Grid: 5-View Vertical Rail + Main Viewer */}
      <div className="flex flex-col-reverse md:flex-row gap-3">
        {/* 5+ Labeled Thumbnail Views */}
        <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:max-h-[460px] p-0.5 no-scrollbar">
          {/* Thumb 1: Front View (Primary Real Photo) */}
          <button
            type="button"
            onClick={() => { setView("front"); setSelectedRealIdx(0); }}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-slate-50 ${
              view === "front" && selectedRealIdx === 0
                ? "border-indigo-600 ring-2 ring-indigo-200"
                : "border-slate-200 hover:border-slate-300"
            }`}
            title="View 1: Front Studio Photo"
          >
            <ImageWithFallback src={primaryImage} alt={`${productName} front`} category={category} subcategory={subcategory} productName={productName} fit="contain" className="w-full h-full p-1" />
            <span className="absolute bottom-0 inset-x-0 bg-slate-900/75 text-white text-[7px] font-bold text-center py-0.5">FRONT</span>
          </button>

          {/* Extra real angles if product has multiple real images (e.g. DummyJSON) */}
          {safeImages.slice(1, 4).map((imgUrl, idx) => (
            <button
              key={imgUrl}
              type="button"
              onClick={() => { setView("front"); setSelectedRealIdx(idx + 1); }}
              className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-slate-50 ${
                view === "front" && selectedRealIdx === idx + 1
                  ? "border-indigo-600 ring-2 ring-indigo-200"
                  : "border-slate-200 hover:border-slate-300"
              }`}
              title={`Real Photo Angle ${idx + 2}`}
            >
              <ImageWithFallback src={imgUrl} alt={`${productName} angle ${idx + 2}`} category={category} subcategory={subcategory} productName={productName} fit="contain" className="w-full h-full p-1" />
              <span className="absolute bottom-0 inset-x-0 bg-indigo-700/85 text-white text-[7px] font-bold text-center py-0.5">ANGLE {idx + 2}</span>
            </button>
          ))}

          {/* Thumb 2: Back & Reverse View */}
          <button
            type="button"
            onClick={() => setView("back")}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-slate-900 ${
              view === "back" ? "border-indigo-600 ring-2 ring-indigo-200" : "border-slate-200 hover:border-indigo-300"
            }`}
            title="View 2: Back & Reverse Details"
          >
            <ImageWithFallback
              src={backImage}
              alt={`${productName} back`}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="cover"
              className="w-full h-full opacity-55"
              style={!hasRealBackAngle ? { transform: "scaleX(-1)" } : undefined}
            />
            <span className="absolute bottom-0 inset-x-0 bg-slate-900/85 text-white text-[7px] font-bold text-center py-0.5">BACK</span>
          </button>

          {/* Thumb 3: Structure & Anatomy */}
          <button
            type="button"
            onClick={() => setView("structure")}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-indigo-50 flex flex-col items-center justify-center text-indigo-700 ${
              view === "structure" ? "border-indigo-600 ring-2 ring-indigo-200" : "border-slate-200 hover:border-indigo-300"
            }`}
            title="View 3: Structure & Layers"
          >
            <Layers className="w-5 h-5 mb-0.5" />
            <span className="text-[7px] font-black tracking-wide">BUILD</span>
          </button>

          {/* Thumb 4: How It Is Made */}
          <button
            type="button"
            onClick={() => setView("made")}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-emerald-50 flex flex-col items-center justify-center text-emerald-700 ${
              view === "made" ? "border-emerald-600 ring-2 ring-emerald-200" : "border-slate-200 hover:border-emerald-300"
            }`}
            title="View 4: How It Is Made"
          >
            <Wrench className="w-5 h-5 mb-0.5" />
            <span className="text-[7px] font-black tracking-wide">MADE</span>
          </button>

          {/* Thumb 5: Details Sheet */}
          <button
            type="button"
            onClick={() => setView("details")}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-amber-50 flex flex-col items-center justify-center text-amber-800 ${
              view === "details" ? "border-amber-500 ring-2 ring-amber-200" : "border-slate-200 hover:border-amber-300"
            }`}
            title="View 5: Full Product Details"
          >
            <FileText className="w-5 h-5 mb-0.5" />
            <span className="text-[7px] font-black tracking-wide">SPECS</span>
          </button>
        </div>

        {/* Main Viewer Stage */}
        <div className="flex-1 relative rounded-2xl overflow-hidden border border-slate-200/80 shadow-subtle bg-slate-50">
          {selectedColor && view === "front" && (
            <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm">
              <span className="w-3 h-3 rounded-full border border-slate-300" style={{ backgroundColor: colorHex || "#6366f1" }} />
              <span className="text-[10px] font-bold text-slate-700">{selectedColor}</span>
            </div>
          )}

          {/* ========== VIEW 1: FRONT / REAL ANGLES ========== */}
          {view === "front" && (
            <div className="relative group">
              <div
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                onClick={() => setIsZoomOpen(true)}
                className="w-full aspect-square relative cursor-crosshair flex items-center justify-center overflow-hidden p-6"
              >
                <ImageWithFallback
                  src={activeRealImage}
                  alt={productName}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className={`w-full h-full transition-transform duration-200 ${isHovering ? "scale-150" : "scale-100"}`}
                  style={isHovering ? { transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%` } : undefined}
                  fallbackText={productName}
                />
              </div>

              <div className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[10px] font-bold shadow flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>{selectedRealIdx === 0 ? "Front • Unique" : `Angle ${selectedRealIdx + 1} • Unique`}</span>
              </div>

              <button
                type="button"
                onClick={() => { setView("live"); setIsPlaying(true); }}
                className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 text-white text-[11px] font-bold shadow-lg"
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>Live Demo</span>
                <Play className="w-3 h-3 fill-white" />
              </button>

              <button
                type="button"
                onClick={() => setIsZoomOpen(true)}
                className="absolute bottom-3 right-3 z-10 p-2 rounded-xl bg-white/95 hover:bg-white shadow-sm text-slate-600 hover:text-indigo-600"
                title="Fullscreen Zoom"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ========== VIEW 2: BACK & REVERSE CONSTRUCTION ========== */}
          {view === "back" && (
            <div className="w-full aspect-square bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white p-4 sm:p-5 flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
                  {hasRealBackAngle ? "Real Secondary Angle" : "Back & Reverse Inspection"}
                </span>
                <FlipHorizontal2 className="w-4 h-4 text-indigo-300" />
              </div>

              <div className="flex-1 flex items-center justify-center min-h-0 py-2">
                <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl bg-white/95 p-3 shadow-2xl flex items-center justify-center">
                  <ImageWithFallback
                    src={backImage}
                    alt={`${productName} rear view`}
                    category={category}
                    subcategory={subcategory}
                    productName={productName}
                    fit="contain"
                    className="w-full h-full"
                    style={!hasRealBackAngle ? { transform: "scaleX(-1)" } : undefined}
                  />
                </div>
              </div>

              <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-2xl p-3 space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                  Rear &amp; Reverse Highlights
                </p>
                {craft.backViewHighlights.slice(0, 3).map((line, i) => (
                  <p key={i} className="text-[11px] text-slate-200 flex items-start gap-1.5 leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* ========== VIEW 3: STRUCTURE & ANATOMY ========== */}
          {view === "structure" && (
            <div className="w-full aspect-square bg-gradient-to-br from-indigo-50 via-white to-slate-100 p-4 sm:p-5 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                    Structure &amp; Build Layers
                  </span>
                  <Layers className="w-4 h-4 text-indigo-600" />
                </div>
                <h4 className="text-sm font-extrabold text-slate-900 line-clamp-1">{productName}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{craft.materialsSummary}</p>
              </div>

              <div className="space-y-2 my-3">
                {craft.structureLayers.map((layer, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-lg ${layer.color} text-white font-black text-xs flex items-center justify-center shrink-0`}>
                      L{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900">{layer.name}</p>
                      <p className="text-[10px] font-semibold text-indigo-700">{layer.material}</p>
                      <p className="text-[10px] text-slate-500 leading-snug">{layer.purpose}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[10px] font-semibold text-slate-600 bg-white/80 border border-slate-200 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{craft.qualityStandard}</span>
              </p>
            </div>
          )}

          {/* ========== VIEW 4: HOW IT IS MADE ========== */}
          {view === "made" && (
            <div className="w-full aspect-square bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-4 sm:p-5 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                    How It Is Made
                  </span>
                  <Wrench className="w-4 h-4 text-emerald-700" />
                </div>
                <p className="text-[11px] font-semibold text-slate-700">{craft.origin}</p>
              </div>

              <div className="space-y-2 my-2">
                {craft.howItsMade.map((step) => (
                  <div key={step.step} className="flex items-start gap-2.5 bg-white border border-emerald-100 rounded-xl p-2 shadow-sm">
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {step.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-slate-900">{step.title}</p>
                      <p className="text-[10px] text-slate-600 leading-snug">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[10px] text-emerald-800 font-semibold bg-emerald-100/70 rounded-xl px-3 py-1.5">
                Care: {craft.careInstructions}
              </p>
            </div>
          )}

          {/* ========== VIEW 5: FULL PRODUCT DETAILS CARD ========== */}
          {view === "details" && (
            <div className="w-full aspect-square bg-gradient-to-br from-amber-50/70 via-white to-slate-50 p-4 sm:p-5 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950">
                    Complete Product Details
                  </span>
                  <FileText className="w-4 h-4 text-amber-700" />
                </div>
                <h4 className="text-xs font-extrabold text-slate-900 line-clamp-2">{productName}</h4>
              </div>

              <div className="grid grid-cols-1 gap-1.5 my-2 text-[11px]">
                <div className="flex justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500 font-semibold">Brand</span>
                  <span className="font-bold text-slate-900 text-right">{product?.brand || "Verified"}</span>
                </div>
                <div className="flex justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500 font-semibold">SKU</span>
                  <span className="font-mono font-bold text-slate-900 text-right">{product?.sku || "N/A"}</span>
                </div>
                {Object.entries(product?.specifications || {}).slice(0, 5).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <span className="text-slate-500 font-semibold truncate">{k}</span>
                    <span className="font-bold text-slate-900 text-right truncate max-w-[60%]">{String(v)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 bg-slate-100 rounded-xl px-3 py-1.5">
                <span>{product?.warranty || "Brand Warranty"}</span>
                <span>{product?.returnInfo || "7-Day Return"}</span>
              </div>
            </div>
          )}

          {/* ========== LIVE DEMO ========== */}
          {view === "live" && (
            <div className="relative w-full aspect-square bg-slate-950 text-white flex flex-col justify-between overflow-hidden select-none">
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                <ImageWithFallback
                  src={primaryImage}
                  alt={`${productName} live demo`}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className="w-full h-full p-8 transition-all duration-700 ease-out"
                  style={{
                    transform: `scale(${currentStep.zoomScale})`,
                    transformOrigin: currentStep.origin,
                    filter: isEffectActive ? "brightness(1.06) contrast(1.06)" : "brightness(0.78)",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-slate-950/55 pointer-events-none" />
                {isEffectActive && (
                  <span className={`absolute w-52 h-52 rounded-full border-2 ${demoConfig.accentRing} animate-ping pointer-events-none`} style={{ animationDuration: "2.3s" }} />
                )}
                {demoConfig.hotspots.map((hs) => {
                  const isOpen = activeHotspot === hs.id;
                  return (
                    <div key={hs.id} style={{ left: `${hs.x}%`, top: `${hs.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 z-20">
                      <button
                        type="button"
                        onClick={() => { setActiveHotspot(isOpen ? null : hs.id); setIsPlaying(false); }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center shadow-lg ${isOpen ? "bg-white text-slate-950" : "bg-indigo-600 text-white ring-4 ring-white/25"}`}
                      >
                        <Plus className={`w-3.5 h-3.5 ${isOpen ? "rotate-45" : ""}`} />
                      </button>
                      {isOpen && (
                        <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-44 p-2.5 rounded-xl bg-slate-900/95 border border-slate-700 text-left z-30">
                          <p className="text-[10px] font-black uppercase text-indigo-300">{hs.label}</p>
                          <p className="text-[11px] text-slate-100 mt-0.5 line-clamp-3">{hs.detail}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="relative z-10 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 bg-slate-900/80 rounded-full px-3 py-1 border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-wider">LIVE • {demoConfig.modeTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEffectActive((v) => !v)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200"
                >
                  <Zap className="w-3 h-3" />
                  <span>{isEffectActive ? "ON" : "OFF"}</span>
                </button>
              </div>

              <div className="relative z-10 p-4 space-y-2">
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded bg-gradient-to-r ${demoConfig.accentGradient}`}>{currentStep.badge}</span>
                <h4 className="text-sm font-extrabold">{currentStep.title}</h4>
                <p className="text-[11px] text-slate-200/90 line-clamp-2">{currentStep.description}</p>
                <div className="flex items-center gap-2 pt-1">
                  <button type="button" onClick={() => { setDemoStep((d) => (d - 1 + demoConfig.steps.length) % demoConfig.steps.length); setIsPlaying(false); }} className="p-1.5 rounded-lg bg-white/15"><ChevronLeft className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setIsPlaying((p) => !p)} className="px-2.5 py-1 rounded-lg bg-white text-slate-950 font-bold text-[10px] flex items-center gap-1">
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-slate-950" />}
                    {isPlaying ? "Pause" : "Play"}
                  </button>
                  <button type="button" onClick={() => { setDemoStep((d) => (d + 1) % demoConfig.steps.length); setIsPlaying(false); }} className="p-1.5 rounded-lg bg-white/15"><ChevronRight className="w-3.5 h-3.5" /></button>
                  <span className="ml-auto text-[10px] font-mono text-slate-300">{demoStep + 1}/{demoConfig.steps.length}</span>
                </div>
              </div>
            </div>
          )}

          {/* ========== 360° INTERACTIVE TILT ========== */}
          {view === "360" && (
            <div
              className="relative w-full aspect-square bg-gradient-to-br from-slate-100 via-white to-indigo-50 flex flex-col items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing select-none"
              style={{ perspective: "1000px" }}
              onMouseDown={(e) => handleDragStart(e.clientX, e.clientY)}
              onMouseMove={(e) => handleDragMove(e.clientX, e.clientY)}
              onMouseUp={() => setIsDragging(false)}
              onMouseLeave={() => setIsDragging(false)}
            >
              <div className="w-3/4 h-3/4 flex items-center justify-center" style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}>
                <ImageWithFallback src={primaryImage} alt={`${productName} 360`} category={category} subcategory={subcategory} productName={productName} fit="contain" draggable={false} className="w-full h-full drop-shadow-2xl pointer-events-none" />
              </div>
              <div className="absolute top-3 right-3 flex gap-1.5">
                <button type="button" onClick={() => setAutoSpin((s) => !s)} className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${autoSpin ? "bg-indigo-600 text-white" : "bg-white text-slate-700"}`}>
                  {autoSpin ? "Auto-Spin ON" : "Auto-Spin OFF"}
                </button>
              </div>
              <div className="absolute bottom-3 inset-x-3 text-[10px] font-semibold text-slate-600 bg-white/85 rounded-xl px-3 py-1.5 flex items-center justify-between border border-slate-200">
                <span className="flex items-center gap-1"><RotateCw className="w-3.5 h-3.5 text-indigo-600" /> Drag to rotate preview</span>
                <span className="font-mono text-indigo-700">{Math.round(tilt.y)}° / {Math.round(tilt.x)}°</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Caption Bar */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span>
          {hasRealBackAngle
            ? `${safeImages.length} unique real photos + Back, Structure, How-Made & Spec views`
            : "5 product views: Front, Back, Structure, How It Is Made & Full Details"}
        </span>
      </div>

      {/* Fullscreen Zoom Modal */}
      {isZoomOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setIsZoomOpen(false)}>
          <button type="button" onClick={() => setIsZoomOpen(false)} className="absolute top-6 right-6 p-3 text-slate-300 hover:text-white rounded-full bg-slate-800">
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-4xl max-h-[85vh] flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <ImageWithFallback src={activeRealImage} alt={productName} category={category} subcategory={subcategory} productName={productName} fit="contain" className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl bg-white p-4" />
          </div>
        </div>
      )}
    </div>
  );
};
