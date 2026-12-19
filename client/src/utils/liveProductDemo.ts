import { Product } from "../types";

export interface DemoStep {
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  zoomScale: number;
  origin: string;
  metricLabel: string;
  metricValue: string;
}

export interface HotspotPin {
  id: string;
  x: number; // percentage
  y: number; // percentage
  label: string;
  detail: string;
}

export interface LiveDemoConfig {
  modeTitle: string;
  toggleLabel: string;
  activeStateLabel: string;
  idleStateLabel: string;
  accentGradient: string;
  accentText: string;
  accentRing: string;
  effectType: "wave" | "scan" | "pulse" | "glow" | "thermal" | "grid";
  steps: DemoStep[];
  hotspots: HotspotPin[];
}

function getSpecValue(specs: Record<string, string> | undefined, fallback: string, ...keywords: string[]): string {
  if (!specs) return fallback;
  const entries = Object.entries(specs);
  for (const kw of keywords) {
    const found = entries.find(([k]) => k.toLowerCase().includes(kw.toLowerCase()));
    if (found && found[1]) return String(found[1]);
  }
  return fallback;
}

export function getLiveDemoConfig(product?: Partial<Product>): LiveDemoConfig {
  const cat = (product?.category || "").toLowerCase();
  const specs = product?.specifications;
  const brand = product?.brand || "ShopSphere";
  const features = product?.features || [];

  const buildHotspots = (
    labels: { x: number; y: number; label: string; keys: string[]; fallback: string }[]
  ): HotspotPin[] => {
    const entries = Object.entries(specs || {});
    return labels.map((l, idx) => ({
      id: `hs-${idx}`,
      x: l.x,
      y: l.y,
      label: l.label,
      detail:
        getSpecValue(specs, "", ...l.keys) ||
        features[idx] ||
        (entries[idx] ? `${entries[idx][0]}: ${entries[idx][1]}` : l.fallback),
    }));
  };

  if (cat.includes("mobile")) {
    return {
      modeTitle: "Live Device Walkthrough",
      toggleLabel: "AI Turbo Mode",
      activeStateLabel: "120Hz + AI Optics Active",
      idleStateLabel: "Power Saving Standby",
      accentGradient: "from-indigo-500 to-cyan-500",
      accentText: "text-cyan-300",
      accentRing: "border-cyan-400/60",
      effectType: "scan",
      steps: [
        {
          title: "Power On & Display Boot",
          subtitle: "True-color AMOLED calibration",
          description: `Watch the ${brand} panel come alive with vivid contrast, ultra-smooth touch response, and adaptive brightness.`,
          badge: "Step 1 • Display",
          zoomScale: 1.08,
          origin: "50% 40%",
          metricLabel: "Display",
          metricValue: getSpecValue(specs, "AMOLED 120Hz", "display", "refresh"),
        },
        {
          title: "Optics & Low-Light Capture",
          subtitle: "Multi-frame HDR imaging",
          description: "Intelligent sensor fusion locks focus instantly and balances highlights and shadows in real time.",
          badge: "Step 2 • Camera",
          zoomScale: 1.32,
          origin: "45% 28%",
          metricLabel: "Camera",
          metricValue: getSpecValue(specs, "Pro Multi-Lens", "camera"),
        },
        {
          title: "Compute & Multitasking",
          subtitle: "Sustained flagship throughput",
          description: "Switch smoothly between 4K editing, gaming, and daily apps with intelligent thermal balancing.",
          badge: "Step 3 • Performance",
          zoomScale: 1.18,
          origin: "55% 58%",
          metricLabel: "Processor",
          metricValue: getSpecValue(specs, "Flagship 5G Chip", "processor", "ram"),
        },
        {
          title: "All-Day Battery & Fast Charge",
          subtitle: "Smart power orchestration",
          description: "Adaptive charging preserves cell health while topping you up rapidly before you head out.",
          badge: "Step 4 • Power",
          zoomScale: 1.02,
          origin: "50% 50%",
          metricLabel: "Battery",
          metricValue: getSpecValue(specs, "All-Day Fast Charge", "battery"),
        },
      ],
      hotspots: buildHotspots([
        { x: 28, y: 26, label: "Camera System", keys: ["camera"], fallback: "High-clarity optical imaging array" },
        { x: 68, y: 42, label: "Display Panel", keys: ["display", "refresh"], fallback: "Adaptive vivid screen" },
        { x: 40, y: 74, label: "Battery & Charge", keys: ["battery"], fallback: "Optimized fast charging cell" },
      ]),
    };
  }

  if (cat.includes("laptop")) {
    return {
      modeTitle: "Live Workstation Demo",
      toggleLabel: "Performance Boost",
      activeStateLabel: "Turbo Clock + Active Cooling",
      idleStateLabel: "Quiet Eco Profile",
      accentGradient: "from-violet-500 to-indigo-500",
      accentText: "text-violet-300",
      accentRing: "border-violet-400/60",
      effectType: "grid",
      steps: [
        {
          title: "Instant Wake & Workspace",
          subtitle: "Zero-lag boot & login",
          description: `Open the lid and get straight into ${brand}'s crisp workspace with wide viewing angles and tuned color accuracy.`,
          badge: "Step 1 • Display",
          zoomScale: 1.1,
          origin: "50% 35%",
          metricLabel: "Display",
          metricValue: getSpecValue(specs, "FHD+ Anti-Glare", "display"),
        },
        {
          title: "CPU & Graphics Rendering",
          subtitle: "Heavy workflows made effortless",
          description: "Compile code, render 3D scenes, or edit multi-layer video smoothly without stutter.",
          badge: "Step 2 • Compute",
          zoomScale: 1.28,
          origin: "48% 55%",
          metricLabel: "Processor",
          metricValue: getSpecValue(specs, "Multi-Core Pro", "processor", "gpu"),
        },
        {
          title: "Thermal Airflow Architecture",
          subtitle: "Cool, whisper-quiet acoustics",
          description: "Dual-channel heat dissipation keeps keyboard temperatures comfortable during peak sessions.",
          badge: "Step 3 • Cooling",
          zoomScale: 1.22,
          origin: "60% 68%",
          metricLabel: "Memory",
          metricValue: getSpecValue(specs, "High-Speed RAM + SSD", "ram", "storage"),
        },
        {
          title: "Ports & All-Day Mobility",
          subtitle: "Ready for desk or travel",
          description: "Connect external displays, fast storage, and accessories with a lightweight chassis built to move.",
          badge: "Step 4 • Portability",
          zoomScale: 1.0,
          origin: "50% 50%",
          metricLabel: "Weight",
          metricValue: getSpecValue(specs, "Slim & Portable", "weight", "battery"),
        },
      ],
      hotspots: buildHotspots([
        { x: 50, y: 24, label: "Screen", keys: ["display", "refresh"], fallback: "Crisp calibrated display" },
        { x: 30, y: 66, label: "Compute Core", keys: ["processor", "ram"], fallback: "High-efficiency processor & RAM" },
        { x: 74, y: 60, label: "Battery & Build", keys: ["battery", "weight"], fallback: "Travel-ready endurance" },
      ]),
    };
  }

  if (cat.includes("electron")) {
    return {
      modeTitle: "Live Signal & Output Demo",
      toggleLabel: "Active Noise Control",
      activeStateLabel: "Studio Isolation ON",
      idleStateLabel: "Ambient Passthrough",
      accentGradient: "from-indigo-500 to-amber-500",
      accentText: "text-amber-300",
      accentRing: "border-amber-400/60",
      effectType: "wave",
      steps: [
        {
          title: "One-Tap Wireless Pairing",
          subtitle: "Low-latency stable link",
          description: `Power on your ${brand} device and watch it automatically sync across phones, tablets, and TVs.`,
          badge: "Step 1 • Connect",
          zoomScale: 1.08,
          origin: "50% 45%",
          metricLabel: "Connectivity",
          metricValue: getSpecValue(specs, "Bluetooth 5.3 / Wi-Fi", "connect"),
        },
        {
          title: "Precision Output Tuning",
          subtitle: "Rich depth & crisp clarity",
          description: "Balanced acoustics and calibrated drivers deliver lifelike detail across movies, music, and calls.",
          badge: "Step 2 • Performance",
          zoomScale: 1.3,
          origin: "50% 48%",
          metricLabel: "Output",
          metricValue: getSpecValue(specs, "HD Studio Grade", "audio", "display"),
        },
        {
          title: "Smart Controls & Comfort",
          subtitle: "Effortless everyday operation",
          description: "Tactile response and ergonomic design keep long listening or viewing sessions effortless.",
          badge: "Step 3 • Experience",
          zoomScale: 1.2,
          origin: "38% 60%",
          metricLabel: "Weight",
          metricValue: getSpecValue(specs, "Balanced Build", "weight", "dimension"),
        },
        {
          title: "Extended Power Endurance",
          subtitle: "Rapid top-up ready",
          description: "Engineered for marathon sessions with intelligent power saving and reliable warranty backing.",
          badge: "Step 4 • Endurance",
          zoomScale: 1.0,
          origin: "50% 50%",
          metricLabel: "Power",
          metricValue: getSpecValue(specs, "Long-Life Battery", "power", "battery", "warranty"),
        },
      ],
      hotspots: buildHotspots([
        { x: 35, y: 35, label: "Core Driver / Optics", keys: ["audio", "display"], fallback: "Precision tuned output" },
        { x: 68, y: 48, label: "Smart Link", keys: ["connect"], fallback: "Seamless multi-device sync" },
        { x: 45, y: 74, label: "Power & Warranty", keys: ["power", "warranty"], fallback: "Backed by manufacturer warranty" },
      ]),
    };
  }

  if (cat.includes("shoe")) {
    return {
      modeTitle: "Live Stride & Comfort Demo",
      toggleLabel: "Impact Cushion Sim",
      activeStateLabel: "Active Rebound Flex",
      idleStateLabel: "Neutral Stance",
      accentGradient: "from-emerald-500 to-teal-500",
      accentText: "text-emerald-300",
      accentRing: "border-emerald-400/60",
      effectType: "pulse",
      steps: [
        {
          title: "Heel-Strike Absorption",
          subtitle: "Responsive foam rebound",
          description: `Feel how ${brand}'s midsole compresses smoothly on landing to reduce joint fatigue mile after mile.`,
          badge: "Step 1 • Cushion",
          zoomScale: 1.25,
          origin: "28% 72%",
          metricLabel: "Sole",
          metricValue: getSpecValue(specs, "Shock-Absorbing EVA", "sole"),
        },
        {
          title: "Midfoot Lock & Arch Support",
          subtitle: "Balanced lateral stability",
          description: "Secure lacing and contoured support keep your stride aligned through quick turns and long walks.",
          badge: "Step 2 • Support",
          zoomScale: 1.18,
          origin: "52% 52%",
          metricLabel: "Fit",
          metricValue: getSpecValue(specs, "True-to-Size Fit", "fit", "size"),
        },
        {
          title: "Breathable Upper Airflow",
          subtitle: "All-day cool comfort",
          description: "Engineered upper construction promotes constant ventilation so your feet stay fresh.",
          badge: "Step 3 • Breathability",
          zoomScale: 1.28,
          origin: "55% 32%",
          metricLabel: "Material",
          metricValue: getSpecValue(specs, "Engineered Knit / Leather", "material"),
        },
        {
          title: "Multi-Surface Traction",
          subtitle: "Confident wet & dry grip",
          description: "High-abrasion outsole geometry grips city pavement, gym floors, and everyday paths reliably.",
          badge: "Step 4 • Grip",
          zoomScale: 1.0,
          origin: "50% 50%",
          metricLabel: "Sport Type",
          metricValue: getSpecValue(specs, "Versatile Daily Wear", "sport", "closure"),
        },
      ],
      hotspots: buildHotspots([
        { x: 52, y: 36, label: "Upper Material", keys: ["material"], fallback: "Breathable durable construction" },
        { x: 30, y: 72, label: "Midsole Cushion", keys: ["sole"], fallback: "Energy-returning support" },
        { x: 70, y: 66, label: "Fit & Closure", keys: ["fit", "closure"], fallback: "Locked-in ergonomic fit" },
      ]),
    };
  }

  if (cat.includes("fashion")) {
    return {
      modeTitle: "Live Fit & Fabric Preview",
      toggleLabel: "Texture Zoom",
      activeStateLabel: "Weave Close-Up ON",
      idleStateLabel: "Full Silhouette",
      accentGradient: "from-rose-500 to-indigo-500",
      accentText: "text-rose-300",
      accentRing: "border-rose-400/60",
      effectType: "glow",
      steps: [
        {
          title: "Full Silhouette & Drape",
          subtitle: "Modern tailored cut",
          description: `See how this ${brand} piece frames cleanly across shoulders and waist for effortless day-to-night styling.`,
          badge: "Step 1 • Silhouette",
          zoomScale: 1.02,
          origin: "50% 35%",
          metricLabel: "Fit",
          metricValue: getSpecValue(specs, "Tailored Comfort Fit", "fit"),
        },
        {
          title: "Fabric & Weave Detail",
          subtitle: "Soft, breathable hand-feel",
          description: "Carefully selected textiles retain crisp shape, soft skin feel, and rich color after repeated washes.",
          badge: "Step 2 • Fabric",
          zoomScale: 1.38,
          origin: "48% 48%",
          metricLabel: "Material",
          metricValue: getSpecValue(specs, "Premium Cotton Blend", "material"),
        },
        {
          title: "Stitching & Finishing",
          subtitle: "Reinforced seam precision",
          description: "Double-needle detailing and clean trims keep the garment looking sharp season after season.",
          badge: "Step 3 • Craft",
          zoomScale: 1.26,
          origin: "60% 62%",
          metricLabel: "Pattern",
          metricValue: getSpecValue(specs, "Signature Finish", "pattern", "sleeve"),
        },
        {
          title: "Easy Care Routine",
          subtitle: "Made for real life",
          description: "Low-maintenance fabric resists unnecessary creasing so you're ready in minutes.",
          badge: "Step 4 • Care",
          zoomScale: 1.0,
          origin: "50% 50%",
          metricLabel: "Care",
          metricValue: getSpecValue(specs, "Gentle Machine Wash", "care"),
        },
      ],
      hotspots: buildHotspots([
        { x: 48, y: 28, label: "Neck / Collar", keys: ["sleeve", "pattern"], fallback: "Clean structured detailing" },
        { x: 54, y: 52, label: "Fabric Weave", keys: ["material"], fallback: "Breathable everyday fabric" },
        { x: 35, y: 72, label: "Care & Fit", keys: ["care", "fit"], fallback: "Easy-care tailored fit" },
      ]),
    };
  }

  if (cat.includes("home") || cat.includes("kitchen")) {
    return {
      modeTitle: "Live Kitchen & Home Action",
      toggleLabel: "Live Power Sim",
      activeStateLabel: "Active Heating / Motion ON",
      idleStateLabel: "Ready Standby",
      accentGradient: "from-amber-500 to-orange-500",
      accentText: "text-amber-300",
      accentRing: "border-amber-400/60",
      effectType: "thermal",
      steps: [
        {
          title: "Setup & Countertop Fit",
          subtitle: "Clean compact footprint",
          description: `Position the ${brand} unit seamlessly into your home or kitchen setup — ready straight out of the box.`,
          badge: "Step 1 • Setup",
          zoomScale: 1.04,
          origin: "50% 50%",
          metricLabel: "Dimensions",
          metricValue: getSpecValue(specs, "Space-Saving Build", "dimension", "capacity"),
        },
        {
          title: "One-Touch Operation",
          subtitle: "Consistent results every cycle",
          description: "Intuitive controls deliver even heat, suction, or mixing power with minimal effort.",
          badge: "Step 2 • Action",
          zoomScale: 1.28,
          origin: "50% 42%",
          metricLabel: "Power",
          metricValue: getSpecValue(specs, "High-Efficiency Motor", "power"),
        },
        {
          title: "Capacity & Build Quality",
          subtitle: "Made for daily household use",
          description: "Durable food-safe or home-grade materials clean up quickly after every session.",
          badge: "Step 3 • Capacity",
          zoomScale: 1.22,
          origin: "42% 62%",
          metricLabel: "Material",
          metricValue: getSpecValue(specs, "Heavy-Duty Finish", "material", "capacity"),
        },
        {
          title: "Safety & Warranty Assurance",
          subtitle: "Protected everyday peace of mind",
          description: "Built-in safety protections and reliable warranty coverage support worry-free family cooking.",
          badge: "Step 4 • Safety",
          zoomScale: 1.0,
          origin: "50% 50%",
          metricLabel: "Warranty",
          metricValue: getSpecValue(specs, "Manufacturer Warranty", "warranty"),
        },
      ],
      hotspots: buildHotspots([
        { x: 50, y: 34, label: "Control & Output", keys: ["power"], fallback: "Consistent efficient performance" },
        { x: 34, y: 60, label: "Capacity", keys: ["capacity", "dimension"], fallback: "Family-sized everyday capacity" },
        { x: 68, y: 68, label: "Build & Warranty", keys: ["material", "warranty"], fallback: "Durable easy-clean body" },
      ]),
    };
  }

  if (cat.includes("beauty")) {
    return {
      modeTitle: "Live Application Routine",
      toggleLabel: "Glow Effect",
      activeStateLabel: "Hydrated Finish Preview",
      idleStateLabel: "Natural Base",
      accentGradient: "from-pink-500 to-violet-500",
      accentText: "text-pink-300",
      accentRing: "border-pink-400/60",
      effectType: "glow",
      steps: [
        {
          title: "Step 1: Prep & Dispense",
          subtitle: "Clean, mess-free dosing",
          description: `Take a small amount of ${brand} formula onto clean skin or fingertips for targeted daily use.`,
          badge: "Step 1 • Prep",
          zoomScale: 1.12,
          origin: "50% 42%",
          metricLabel: "Quantity",
          metricValue: getSpecValue(specs, "Full-Size Pack", "quantity", "type"),
        },
        {
          title: "Step 2: Smooth Application",
          subtitle: "Lightweight even blend",
          description: "Glides effortlessly without heaviness or residue, tailored for comfortable everyday wear.",
          badge: "Step 2 • Apply",
          zoomScale: 1.3,
          origin: "50% 52%",
          metricLabel: "Skin/Hair Type",
          metricValue: getSpecValue(specs, "All Skin Types", "skin", "hair", "shade"),
        },
        {
          title: "Step 3: Active Absorption",
          subtitle: "Targeted formula synergy",
          description: "Balanced key ingredients work quickly to nourish, protect, and refresh your routine.",
          badge: "Step 3 • Absorb",
          zoomScale: 1.24,
          origin: "46% 36%",
          metricLabel: "Ingredients",
          metricValue: getSpecValue(specs, "Dermatologist Tested", "ingredient"),
        },
        {
          title: "Step 4: Lasting Finish",
          subtitle: "Confidence all day",
          description: "Enjoy a clean, balanced finish designed to pair smoothly with the rest of your routine.",
          badge: "Step 4 • Finish",
          zoomScale: 1.0,
          origin: "50% 50%",
          metricLabel: "Usage",
          metricValue: getSpecValue(specs, "Daily AM / PM Use", "usage"),
        },
      ],
      hotspots: buildHotspots([
        { x: 50, y: 30, label: "Formula Core", keys: ["ingredient", "product"], fallback: "Balanced skin-friendly actives" },
        { x: 36, y: 58, label: "Suitable For", keys: ["skin", "shade"], fallback: "Gentle everyday compatibility" },
        { x: 68, y: 66, label: "How To Use", keys: ["usage", "quantity"], fallback: "Simple AM/PM application" },
      ]),
    };
  }

  // Generic polished live demo for Sports, Books, Toys, Accessories, etc.
  const isBooks = cat.includes("book");
  const isSports = cat.includes("sport");
  const isToys = cat.includes("toy");

  return {
    modeTitle: isBooks
      ? "Live Look-Inside Preview"
      : isSports
      ? "Live Performance Demo"
      : isToys
      ? "Live Play & Build Demo"
      : "Live Product Walkthrough",
    toggleLabel: isBooks ? "Reader Light" : "Live Highlight",
    activeStateLabel: isBooks ? "Warm Reading Mode ON" : "Interactive Showcase ON",
    idleStateLabel: "Standard Studio View",
    accentGradient: isSports
      ? "from-emerald-500 to-cyan-500"
      : isToys
      ? "from-amber-500 to-pink-500"
      : isBooks
      ? "from-amber-500 to-indigo-500"
      : "from-indigo-500 to-violet-500",
    accentText: "text-indigo-300",
    accentRing: "border-indigo-400/60",
    effectType: isSports ? "pulse" : isToys ? "glow" : "scan",
    steps: [
      {
        title: isBooks ? "Cover & Edition Quality" : isToys ? "Unbox & First Look" : "First Impression & Build",
        subtitle: `${brand} verified craftsmanship`,
        description: isBooks
          ? "Explore crisp print quality, durable binding, and reader-friendly typography designed for long sessions."
          : isToys
          ? "Designed with safe, rounded finishes and engaging colors ready for instant hands-on fun."
          : `Inspect the refined finish and practical ergonomics engineered by ${brand} for daily reliability.`,
        badge: "Step 1 • Overview",
        zoomScale: 1.06,
        origin: "50% 48%",
        metricLabel: isBooks ? "Format" : "Material",
        metricValue: getSpecValue(specs, isBooks ? "Print Edition" : "Premium Grade", "format", "material", "sport"),
      },
      {
        title: isBooks ? "Core Themes & Flow" : isToys ? "Interactive Play Mode" : "In Real-World Action",
        subtitle: "Built to perform every day",
        description:
          features[0] ||
          `See how this ${brand} product handles its primary purpose smoothly with thoughtful design touches.`,
        badge: "Step 2 • In Action",
        zoomScale: 1.28,
        origin: "46% 42%",
        metricLabel: isBooks ? "Author" : isToys ? "Age Group" : "Compatibility",
        metricValue: getSpecValue(specs, isBooks ? brand : "Universal Fit", "author", "age", "compat", "skill"),
      },
      {
        title: isBooks ? "Chapter Pacing & Notes" : "Precision Detailing",
        subtitle: "Thoughtful finishing touches",
        description:
          features[1] ||
          "Clean proportions, reliable materials, and consistent balance make daily handling effortless.",
        badge: "Step 3 • Details",
        zoomScale: 1.22,
        origin: "58% 60%",
        metricLabel: isBooks ? "Pages" : "Dimensions",
        metricValue: getSpecValue(specs, isBooks ? "Complete Edition" : "Compact & Ready", "page", "dimension", "weight", "size"),
      },
      {
        title: isBooks ? "Ready for Your Shelf" : "Everyday Care & Longevity",
        subtitle: "Backed by ShopSphere assurance",
        description:
          product?.warranty ||
          "Includes verified authenticity check, protected packaging, and easy 7-day replacement coverage.",
        badge: "Step 4 • Assurance",
        zoomScale: 1.0,
        origin: "50% 50%",
        metricLabel: isBooks ? "Publisher" : "Warranty",
        metricValue: getSpecValue(specs, isBooks ? brand : "Authentic Assured", "publisher", "warranty", "language"),
      },
    ],
    hotspots: buildHotspots([
      { x: 45, y: 32, label: "Primary Feature", keys: ["material", "author", "compat"], fallback: features[0] || "Precision built core" },
      { x: 68, y: 54, label: "Key Spec", keys: ["weight", "page", "age", "sport"], fallback: features[1] || "Optimized for daily use" },
      { x: 34, y: 70, label: "Assurance", keys: ["warranty", "publisher", "size"], fallback: "Verified ShopSphere quality" },
    ]),
  };
}
