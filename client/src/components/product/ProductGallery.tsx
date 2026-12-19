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
  Eye,
  Plus,
  Zap,
  SlidersHorizontal,
} from "lucide-react";
import { ImageWithFallback } from "../common/ImageWithFallback";
import { Product } from "../../types";
import { getLiveDemoConfig } from "../../utils/liveProductDemo";

interface ProductGalleryProps {
  images: string[];
  productName: string;
  category?: string;
  subcategory?: string;
  product?: Product;
  selectedColor?: string;
}

type GalleryMode = "photo" | "live" | "360" | "detail";

const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111827",
  "midnight black": "#0f172a",
  "obsidian black": "#111827",
  white: "#f8fafc",
  silver: "#cbd5e1",
  "titanium silver": "#cbd5e1",
  "space grey": "#475569",
  "space gray": "#475569",
  grey: "#64748b",
  gray: "#64748b",
  blue: "#2563eb",
  navy: "#1e3a8a",
  "ocean blue": "#0284c7",
  red: "#dc2626",
  crimson: "#b91c1c",
  green: "#059669",
  emerald: "#059669",
  olive: "#4d7c0f",
  gold: "#d97706",
  amber: "#f59e0b",
  yellow: "#eab308",
  pink: "#ec4899",
  rose: "#e11d48",
  "rose gold": "#e11d48",
  purple: "#7c3aed",
  violet: "#6d28d9",
  beige: "#d6c5a3",
  brown: "#78350f",
  orange: "#ea580c",
  teal: "#0d9488",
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
  const [mode, setMode] = useState<GalleryMode>("photo");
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

  // Detail angle selector
  const [detailAngle, setDetailAngle] = useState(0);

  const primaryImage = images[0] || "";
  const demoConfig = getLiveDemoConfig(product || { category, subcategory, name: productName });
  const colorHex = resolveColorHex(selectedColor);

  const DETAIL_CROPS = [
    { label: "Hero Framing", scale: 1.0, origin: "50% 50%", desc: "Full balanced studio view" },
    { label: "Macro Finish", scale: 1.75, origin: "50% 35%", desc: "Close-up texture & craft inspection" },
    { label: "Edge & Base", scale: 1.65, origin: "30% 78%", desc: "Corner & lower build detailing" },
    { label: "Profile Detail", scale: 1.6, origin: "75% 45%", desc: "Side contour & hardware view" },
  ];

  // Auto-advance Live Demo steps when playing
  useEffect(() => {
    if (mode !== "live" || !isPlaying) return;
    const timer = setInterval(() => {
      setDemoStep((prev) => (prev + 1) % demoConfig.steps.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [mode, isPlaying, demoConfig.steps.length]);

  // Smooth auto-spin animation in 360° mode
  useEffect(() => {
    if (mode !== "360" || !autoSpin || isDragging) return;
    let raf = 0;
    let angle = 0;
    const tick = () => {
      angle += 0.025;
      setTilt({
        x: Math.sin(angle * 0.7) * 6,
        y: Math.sin(angle) * 20,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, autoSpin, isDragging]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100));
    setZoomPosition({ x, y });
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

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const currentStep = demoConfig.steps[demoStep] || demoConfig.steps[0];
  const currentCrop = DETAIL_CROPS[detailAngle] || DETAIL_CROPS[0];

  const modeTabs: { id: GalleryMode; label: string; badge?: string; icon: React.ElementType }[] = [
    { id: "photo", label: "Photo", icon: Camera },
    { id: "live", label: "Live Demo", badge: "LIVE", icon: Play },
    { id: "360", label: "360° View", icon: Box },
    { id: "detail", label: "Close-Ups", icon: Eye },
  ];

  return (
    <div className="space-y-3">
      {/* Top Interactive Mode Switcher Bar */}
      <div className="flex items-center gap-1.5 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 overflow-x-auto no-scrollbar">
        {modeTabs.map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setActiveHotspot(null);
              }}
              className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap ${
                active
                  ? tab.id === "live"
                    ? "bg-slate-900 text-white shadow-md"
                    : "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${tab.id === "live" && active ? "text-rose-400 fill-rose-400" : ""}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Gallery Layout */}
      <div className="flex flex-col-reverse md:flex-row gap-3.5">
        {/* Left Thumbnail Rail */}
        <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:max-h-[460px] p-0.5 no-scrollbar">
          {/* Thumb 1: Unique Studio Photo */}
          <button
            type="button"
            onClick={() => setMode("photo")}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-slate-50 ${
              mode === "photo"
                ? "border-indigo-600 ring-2 ring-indigo-200"
                : "border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100"
            }`}
            title="Unique Studio Photo"
          >
            <ImageWithFallback
              src={primaryImage}
              alt={`${productName} primary studio view`}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="contain"
              className="w-full h-full p-1"
            />
          </button>

          {/* Thumb 2: LIVE DEMO (How It Works) */}
          <button
            type="button"
            onClick={() => {
              setMode("live");
              setIsPlaying(true);
            }}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-slate-900 ${
              mode === "live"
                ? "border-rose-500 ring-2 ring-rose-200"
                : "border-slate-300 hover:border-rose-400"
            }`}
            title="Watch Live Demo: How this product works"
          >
            <ImageWithFallback
              src={primaryImage}
              alt={`${productName} live demo`}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="cover"
              className="w-full h-full opacity-45"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/30">
              <div className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg">
                <Play className="w-3 h-3 fill-white ml-0.5" />
              </div>
              <span className="text-[8px] font-black text-white tracking-wider mt-1">
                LIVE
              </span>
            </div>
          </button>

          {/* Thumb 3: 360° Interactive Tilt */}
          <button
            type="button"
            onClick={() => setMode("360")}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-indigo-50 ${
              mode === "360"
                ? "border-indigo-600 ring-2 ring-indigo-200"
                : "border-slate-200 hover:border-indigo-300"
            }`}
            title="Interactive 360° Tilt View"
          >
            <ImageWithFallback
              src={primaryImage}
              alt={`${productName} 360 interactive`}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="cover"
              className="w-full h-full opacity-35"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-indigo-800">
              <RotateCw className="w-4 h-4 mb-0.5" />
              <span className="text-[9px] font-black">360°</span>
            </div>
          </button>

          {/* Thumb 4: Detail Close-Ups */}
          <button
            type="button"
            onClick={() => {
              setMode("detail");
              setDetailAngle(1);
            }}
            className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-slate-50 ${
              mode === "detail"
                ? "border-indigo-600 ring-2 ring-indigo-200"
                : "border-slate-200 hover:border-slate-300"
            }`}
            title="Macro Close-Up Inspection"
          >
            <ImageWithFallback
              src={primaryImage}
              alt={`${productName} macro detail`}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="cover"
              className="w-full h-full scale-150"
            />
            <span className="absolute bottom-0.5 inset-x-0.5 text-[7px] font-bold bg-white/90 text-slate-800 rounded text-center py-0.5">
              ZOOM
            </span>
          </button>
        </div>

        {/* Main Viewer Stage */}
        <div className="flex-1 relative rounded-2xl overflow-hidden border border-slate-200/80 shadow-subtle">
          {/* Selected Color Indicator Badge */}
          {selectedColor && (
            <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm">
              <span
                className="w-3 h-3 rounded-full border border-slate-300"
                style={{ backgroundColor: colorHex || "#6366f1" }}
              />
              <span className="text-[10px] font-bold text-slate-700">{selectedColor}</span>
            </div>
          )}

          {/* ========= MODE 1: UNIQUE STUDIO PHOTO ========= */}
          {mode === "photo" && (
            <div className="bg-slate-50 relative group">
              <div
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                onClick={() => setIsZoomOpen(true)}
                className="w-full aspect-square relative cursor-crosshair flex items-center justify-center overflow-hidden p-6"
              >
                <ImageWithFallback
                  src={primaryImage}
                  alt={productName}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className={`w-full h-full transition-transform duration-200 ${
                    isHovering ? "scale-150" : "scale-100"
                  }`}
                  style={
                    isHovering
                      ? { transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%` }
                      : undefined
                  }
                  fallbackText={productName}
                />
              </div>

              {/* Unique Photo Verified Badge */}
              <div className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[10px] font-bold shadow flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Unique Photo</span>
              </div>

              {/* CTA pill to jump into Live Demo */}
              <button
                type="button"
                onClick={() => {
                  setMode("live");
                  setIsPlaying(true);
                }}
                className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 text-white text-[11px] font-bold shadow-lg backdrop-blur-sm transition-all active:scale-95"
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>See Live Product Demo</span>
                <Play className="w-3 h-3 fill-white" />
              </button>

              {/* Fullscreen Zoom Trigger */}
              <button
                type="button"
                onClick={() => setIsZoomOpen(true)}
                className="absolute bottom-3 right-3 z-10 p-2 rounded-xl bg-white/95 hover:bg-white shadow-sm text-slate-600 hover:text-indigo-600 transition-all"
                title="Open Fullscreen Zoom"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ========= MODE 2: LIVE DEMO (HOW IT WORKS) ========= */}
          {mode === "live" && (
            <div className="relative w-full aspect-square bg-slate-950 text-white flex flex-col justify-between overflow-hidden select-none">
              {/* Live Animated Product Backdrop */}
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                <ImageWithFallback
                  src={primaryImage}
                  alt={`${productName} live working demo`}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className="w-full h-full p-8 transition-all duration-700 ease-out"
                  style={{
                    transform: `scale(${currentStep.zoomScale})`,
                    transformOrigin: currentStep.origin,
                    filter: isEffectActive ? "brightness(1.06) contrast(1.06)" : "brightness(0.78) saturate(0.8)",
                  }}
                />

                {/* Soft Studio Vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-slate-950/55 pointer-events-none" />

                {/* Dynamic Category-Aware Animated Effect Layer */}
                {isEffectActive && demoConfig.effectType === "wave" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className={`absolute w-40 h-40 rounded-full border-2 ${demoConfig.accentRing} animate-ping`} style={{ animationDuration: "2.4s" }} />
                    <span className={`absolute w-64 h-64 rounded-full border ${demoConfig.accentRing} animate-pulse`} />
                  </div>
                )}

                {isEffectActive && demoConfig.effectType === "pulse" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className={`absolute w-52 h-52 rounded-full border-2 ${demoConfig.accentRing} animate-ping`} style={{ animationDuration: "2.1s" }} />
                    <span className={`absolute w-72 h-72 rounded-full border ${demoConfig.accentRing} opacity-40`} />
                  </div>
                )}

                {isEffectActive && demoConfig.effectType === "scan" && (
                  <div
                    className="absolute inset-x-8 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_16px_rgba(34,211,238,0.9)] pointer-events-none animate-bounce"
                    style={{ top: `${28 + demoStep * 14}%`, animationDuration: "2.6s" }}
                  />
                )}

                {isEffectActive && demoConfig.effectType === "thermal" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-60 h-60 rounded-full bg-amber-500/15 blur-3xl animate-pulse" />
                  </div>
                )}

                {isEffectActive && demoConfig.effectType === "glow" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className={`w-64 h-64 rounded-full bg-gradient-to-tr ${demoConfig.accentGradient} opacity-20 blur-3xl animate-pulse`} />
                  </div>
                )}

                {isEffectActive && demoConfig.effectType === "grid" && (
                  <div
                    className="absolute inset-0 opacity-20 pointer-events-none"
                    style={{
                      backgroundImage:
                        "linear-gradient(rgba(129,140,248,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(129,140,248,0.35) 1px, transparent 1px)",
                      backgroundSize: "36px 36px",
                    }}
                  />
                )}

                {/* Interactive Spec Hotspots on the Live Product */}
                {demoConfig.hotspots.map((hs) => {
                  const isOpen = activeHotspot === hs.id;
                  return (
                    <div
                      key={hs.id}
                      style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveHotspot(isOpen ? null : hs.id);
                          setIsPlaying(false);
                        }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center shadow-lg transition-all ${
                          isOpen
                            ? "bg-white text-slate-950 scale-110 ring-4 ring-indigo-500/50"
                            : "bg-indigo-600/90 hover:bg-indigo-500 text-white ring-4 ring-white/25"
                        }`}
                        title={hs.label}
                      >
                        <Plus className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-45" : ""}`} />
                      </button>

                      {isOpen && (
                        <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-44 p-2.5 rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700 shadow-2xl text-left z-30">
                          <p className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                            {hs.label}
                          </p>
                          <p className="text-[11px] text-slate-100 leading-snug mt-0.5 line-clamp-3">
                            {hs.detail}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Top Overlay Header */}
              <div className="relative z-10 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-full px-3 py-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-wider">
                    LIVE • {demoConfig.modeTitle}
                  </span>
                </div>

                {/* Live Interactive Feature Toggle */}
                <button
                  type="button"
                  onClick={() => setIsEffectActive((v) => !v)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all backdrop-blur-md ${
                    isEffectActive
                      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                      : "bg-slate-800/80 border-slate-600 text-slate-300"
                  }`}
                >
                  <Zap className={`w-3 h-3 ${isEffectActive ? "text-emerald-300 fill-emerald-300" : ""}`} />
                  <span>{isEffectActive ? demoConfig.toggleLabel + ": ON" : demoConfig.toggleLabel + ": OFF"}</span>
                </button>
              </div>

              {/* Bottom Step Walkthrough Panel */}
              <div className="relative z-10 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-gradient-to-r ${demoConfig.accentGradient} text-white`}
                      >
                        {currentStep.badge}
                      </span>
                      <span className="text-[10px] text-slate-300 font-semibold hidden sm:inline">
                        {isEffectActive ? demoConfig.activeStateLabel : demoConfig.idleStateLabel}
                      </span>
                    </div>
                    <h4 className="text-sm sm:text-base font-extrabold text-white leading-tight">
                      {currentStep.title}
                    </h4>
                    <p className="text-[11px] text-slate-200/90 leading-snug mt-0.5 line-clamp-2">
                      {currentStep.description}
                    </p>
                  </div>

                  {/* Live Spec Callout Pill */}
                  <div className="shrink-0 bg-white/10 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 text-right max-w-[130px]">
                    <span className="block text-[9px] uppercase tracking-wider text-slate-300">
                      {currentStep.metricLabel}
                    </span>
                    <span className="block text-[10px] font-bold text-white truncate">
                      {currentStep.metricValue}
                    </span>
                  </div>
                </div>

                {/* Playback Controls + Step Progress Dots */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDemoStep((prev) => (prev - 1 + demoConfig.steps.length) % demoConfig.steps.length);
                        setIsPlaying(false);
                      }}
                      className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
                      aria-label="Previous demo step"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-slate-950 font-bold text-[10px] hover:bg-slate-100 transition-colors"
                    >
                      {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-slate-950" />}
                      <span>{isPlaying ? "Pause" : "Play"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDemoStep((prev) => (prev + 1) % demoConfig.steps.length);
                        setIsPlaying(false);
                      }}
                      className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
                      aria-label="Next demo step"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Step Indicator Bars */}
                  <div className="flex-1 flex items-center gap-1.5">
                    {demoConfig.steps.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setDemoStep(idx);
                          setIsPlaying(false);
                        }}
                        className={`h-1.5 rounded-full transition-all flex-1 ${
                          idx === demoStep ? "bg-white" : idx < demoStep ? "bg-white/55" : "bg-white/20"
                        }`}
                        title={s.title}
                      />
                    ))}
                  </div>

                  <span className="text-[10px] font-mono text-slate-300 shrink-0">
                    {demoStep + 1}/{demoConfig.steps.length}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ========= MODE 3: INTERACTIVE 360° TILT ========= */}
          {mode === "360" && (
            <div
              className="relative w-full aspect-square bg-gradient-to-br from-slate-100 via-white to-indigo-50 flex flex-col items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing select-none"
              style={{ perspective: "1000px" }}
              onMouseDown={(e) => handleDragStart(e.clientX, e.clientY)}
              onMouseMove={(e) => handleDragMove(e.clientX, e.clientY)}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              onTouchStart={(e) => {
                if (e.touches[0]) handleDragStart(e.touches[0].clientX, e.touches[0].clientY);
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) handleDragMove(e.touches[0].clientX, e.touches[0].clientY);
              }}
              onTouchEnd={handleDragEnd}
            >
              {/* Soft Studio Shadow Floor */}
              <div
                className="w-48 h-6 rounded-full bg-slate-900/10 blur-xl absolute bottom-14 transition-transform duration-150"
                style={{ transform: `translateX(${tilt.y * 0.8}px) scaleX(${1 - Math.abs(tilt.y) / 140})` }}
              />

              <div
                className="w-3/4 h-3/4 relative flex items-center justify-center transition-transform duration-75"
                style={{
                  transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                  transformStyle: "preserve-3d",
                }}
              >
                <ImageWithFallback
                  src={primaryImage}
                  alt={`${productName} 360 interactive view`}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  draggable={false}
                  className="w-full h-full drop-shadow-2xl pointer-events-none"
                />

                {/* Dynamic Studio Light Sheen */}
                <div
                  className="absolute inset-0 rounded-2xl pointer-events-none opacity-35"
                  style={{
                    background: `radial-gradient(circle at ${50 + tilt.y * 1.4}% ${45 - tilt.x * 1.8}%, rgba(255,255,255,0.9), transparent 55%)`,
                  }}
                />
              </div>

              {/* Top & Bottom Controls */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAutoSpin((s) => !s);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shadow-sm transition-colors ${
                    autoSpin
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {autoSpin ? "Auto-Spin ON" : "Auto-Spin OFF"}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAutoSpin(false);
                    setTilt({ x: 0, y: 0 });
                  }}
                  className="px-2 py-1 rounded-full bg-white text-slate-600 border border-slate-200 text-[10px] font-bold hover:bg-slate-50"
                >
                  Reset
                </button>
              </div>

              <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-[10px] font-semibold text-slate-600 bg-white/85 backdrop-blur-md border border-slate-200/80 rounded-xl px-3 py-1.5">
                <span className="flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5 text-indigo-600" />
                  Drag to tilt & inspect every angle
                </span>
                <span className="font-mono text-indigo-700">
                  {Math.round(tilt.y)}° / {Math.round(tilt.x)}°
                </span>
              </div>
            </div>
          )}

          {/* ========= MODE 4: MACRO CLOSE-UP PERSPECTIVES ========= */}
          {mode === "detail" && (
            <div className="relative w-full aspect-square bg-slate-50 flex flex-col justify-between overflow-hidden">
              <div className="w-full h-full flex items-center justify-center p-6 overflow-hidden">
                <ImageWithFallback
                  src={primaryImage}
                  alt={`${productName} - ${currentCrop.label}`}
                  category={category}
                  subcategory={subcategory}
                  productName={productName}
                  fit="contain"
                  className="w-full h-full transition-all duration-500 ease-out"
                  style={{
                    transform: `scale(${currentCrop.scale})`,
                    transformOrigin: currentCrop.origin,
                  }}
                />
              </div>

              <div className="absolute bottom-3 inset-x-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-2.5 shadow-lg">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-700">
                    <SlidersHorizontal className="w-3 h-3 text-indigo-600" />
                    {currentCrop.label}: <span className="font-normal text-slate-500">{currentCrop.desc}</span>
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {DETAIL_CROPS.map((crop, idx) => (
                    <button
                      key={crop.label}
                      type="button"
                      onClick={() => setDetailAngle(idx)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-all truncate ${
                        detailAngle === idx
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {crop.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Helper Caption */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span>
          {mode === "live"
            ? "Tap any + pin on the product to inspect real specs live"
            : mode === "360"
            ? "Click & drag (or swipe) to rotate the product preview"
            : "100% unique product photograph — zero duplicates across catalog"}
        </span>
        <button
          type="button"
          onClick={() => setMode(mode === "live" ? "photo" : "live")}
          className="font-bold text-indigo-600 hover:text-indigo-800 whitespace-nowrap ml-2"
        >
          {mode === "live" ? "Back to Photo" : "Launch Live Demo →"}
        </button>
      </div>

      {/* Fullscreen Modal View */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            className="absolute top-6 right-6 p-3 text-slate-300 hover:text-white rounded-full bg-slate-800 hover:bg-slate-700 transition-colors"
            aria-label="Close fullscreen zoom"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            className="max-w-4xl max-h-[85vh] relative flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <ImageWithFallback
              src={primaryImage}
              alt={productName}
              category={category}
              subcategory={subcategory}
              productName={productName}
              fit="contain"
              className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl bg-white p-4"
            />
          </div>
        </div>
      )}
    </div>
  );
};
