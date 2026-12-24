import { Product } from "../types";

export interface StructureLayer {
  name: string;
  material: string;
  purpose: string;
  color: string;
}

export interface CraftStep {
  step: number;
  title: string;
  detail: string;
}

export interface ProductCraftDetails {
  materialsSummary: string;
  origin: string;
  qualityStandard: string;
  careInstructions: string;
  backViewHighlights: string[];
  structureLayers: StructureLayer[];
  howItsMade: CraftStep[];
}

function getSpec(specs: Record<string, string> | undefined, fallback: string, ...keys: string[]): string {
  if (!specs) return fallback;
  const entries = Object.entries(specs);
  for (const k of keys) {
    const found = entries.find(([ek]) => ek.toLowerCase().includes(k.toLowerCase()));
    if (found && found[1]) return String(found[1]);
  }
  return fallback;
}

export function getProductCraftDetails(product: Partial<Product>): ProductCraftDetails {
  const cat = (product.category || "").toLowerCase();
  const brand = product.brand || "ShopSphere Verified";
  const specs = product.specifications;

  if (cat.includes("mobile")) {
    return {
      materialsSummary: "Aerospace aluminum/titanium frame, toughened ceramic-glass front & matte glass back",
      origin: `Assembled for ${brand} in ISO-9001 certified electronics plants`,
      qualityStandard: "IP-rated seal test, 48-hour thermal burn-in & RF signal certification",
      careInstructions: "Clean with a dry microfiber cloth. Avoid harsh chemicals or prolonged direct moisture.",
      backViewHighlights: [
        `Rear optics module: ${getSpec(specs, "Multi-lens optical camera array", "camera")}`,
        "Scratch-resistant matte glass back panel with fingerprint-repellent coating",
        "Integrated wireless charging coil & NFC antenna beneath rear shell",
        "Precision bottom USB-C port, stereo speaker grille & dual-SIM tray",
      ],
      structureLayers: [
        { name: "Front Glass & Display", material: "Gorilla-grade Glass + AMOLED", purpose: "Touch sensitivity & vivid HDR visuals", color: "bg-indigo-500" },
        { name: "Compute & Memory Board", material: getSpec(specs, "Multi-Core 5G SoC", "processor"), purpose: "High-speed AI processing & efficiency", color: "bg-cyan-500" },
        { name: "Thermal & Battery Core", material: getSpec(specs, "Li-Ion Fast Charge Cell", "battery"), purpose: "All-day power & heat dissipation", color: "bg-emerald-500" },
        { name: "Rear Chassis Shell", material: "Anodized Alloy + Matte Glass", purpose: "Drop rigidity & comfortable hand grip", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "CNC Chassis Milling", detail: "Solid alloy blocks are precision-machined to sub-millimeter tolerance for frame rigidity." },
        { step: 2, title: "SMT Logic Board Assembly", detail: "Clean-room robots mount the processor, RAM, storage, and 5G RF chips automatically." },
        { step: 3, title: "Optical & Display Calibration", detail: "Each camera sensor and display panel is color-calibrated under studio reference lighting." },
        { step: 4, title: "Drop, Thermal & Seal QA", detail: "Every unit passes battery safety, call audio, speaker, and pressure seal verification." },
        { step: 5, title: "Plastic-Free Retail Packaging", detail: "Sealed in recyclable pulp trays with authenticity serial label and documentation." },
      ],
    };
  }

  if (cat.includes("laptop")) {
    return {
      materialsSummary: "CNC-milled recycled aluminum chassis, anti-glare IPS/OLED panel & copper heat pipes",
      origin: `Precision built for ${brand} under RoHS & Energy Star standards`,
      qualityStandard: "Hinge 25,000-cycle test, keyboard endurance & thermal throttling QA",
      careInstructions: "Keep exhaust vents clear on flat surfaces. Wipe screen gently with a dry lint-free cloth.",
      backViewHighlights: [
        "Bottom intake vent matrix tuned for quiet dual-fan airflow",
        "Non-slip silicone rubber feet raising chassis for cooling clearance",
        "Serviceable underside access panel & etched compliance serial badge",
        "Side I/O ports: USB-C PD, HDMI, audio jack & high-speed data slots",
      ],
      structureLayers: [
        { name: "Display Lid Assembly", material: getSpec(specs, "FHD+/OLED Anti-Glare Panel", "display"), purpose: "Accurate color & eye comfort", color: "bg-violet-500" },
        { name: "Keyboard & Deck", material: "Scissor-Switch Matrix + Alloy Deck", purpose: "Tactile typing with zero flex", color: "bg-indigo-500" },
        { name: "Motherboard & Cooling", material: getSpec(specs, "Dual Heat-Pipe Thermal Array", "processor", "gpu"), purpose: "Sustained peak compute speed", color: "bg-amber-500" },
        { name: "Base Enclosure & Battery", material: "Recycled Aluminum + Li-Po Pack", purpose: "Rigid portability & long backup", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Unibody Shell Forming", detail: "Recycled aluminum sheets are stamped, CNC-finished, and bead-blasted for a matte texture." },
        { step: 2, title: "Mainboard & SSD Integration", detail: "High-speed NVMe storage, memory, and processor dies are soldered and tested electrically." },
        { step: 3, title: "Hinge & Display Bonding", detail: "Precision torque hinges are aligned so the lid opens smoothly with one hand." },
        { step: 4, title: "24-Hour Stress Testing", detail: "Thermal load, battery cycle, Wi-Fi throughput, and display uniformity checks." },
        { step: 5, title: "Protective Sleeve & Box", detail: "Cushioned in molded recyclable cardboard with adapter and warranty guide." },
      ],
    };
  }

  if (cat.includes("book")) {
    return {
      materialsSummary: getSpec(specs, "FSC-certified acid-free natural cream paper & laminated matte/gloss cover", "format"),
      origin: `Printed & bound for ${brand} (${getSpec(specs, "Official Edition", "publisher")})`,
      qualityStandard: "Sharp offset typography, lay-flat spine integrity & ISBN authenticity check",
      careInstructions: "Store upright away from direct sunlight and damp moisture to preserve pages.",
      backViewHighlights: [
        "Full synopsis blurb, critical praise & reader takeaway highlights on back cover",
        `Verified ISBN barcode: ${getSpec(specs, "Authentic Print Edition", "isbn")}`,
        "Publisher imprint seal & edition mark on spine & rear panel",
        "Durable laminated corner finish resisting shelf wear",
      ],
      structureLayers: [
        { name: "Front & Back Cover", material: "300 GSM Laminated Cardstock", purpose: "Scuff resistance & vibrant artwork", color: "bg-amber-500" },
        { name: "Spine & Binding", material: "Smyth-Sewn / PUR Adhesive Spine", purpose: "Pages open cleanly without cracking", color: "bg-indigo-500" },
        { name: "Inner Text Block", material: "70–80 GSM Acid-Free Cream Paper", purpose: "Glare-free long reading sessions", color: "bg-emerald-500" },
        { name: "Archival Ink Layer", material: "Soy-Based Eco Offset Ink", purpose: "Crisp high-contrast letterforms", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Editorial Typesetting", detail: "Manuscripts are proofread and laid out with balanced margins and readable font pairing." },
        { step: 2, title: "Eco Offset Printing", detail: "Printed on FSC-certified cream stock using low-VOC soy-based archival inks." },
        { step: 3, title: "Folding & Spine Binding", detail: "Signatures are collated, trimmed cleanly, and bound with durable PUR or sewn spines." },
        { step: 4, title: "Cover Lamination & Trim", detail: "Official cover art is laminated and guillotined to exact retail dimensions." },
        { step: 5, title: "ISBN & Print Inspection", detail: "Verified for page order, crispness, and corner protection before dispatch." },
      ],
    };
  }

  if (cat.includes("shoe")) {
    return {
      materialsSummary: getSpec(specs, "Breathable engineered mesh/leather upper, dual-density EVA midsole & rubber outsole", "material"),
      origin: `Crafted for ${brand} in audited footwear ateliers`,
      qualityStandard: "Flex fatigue test (100k bends), outsole abrasion & wet-grip traction QA",
      careInstructions: "Brush off dry dirt after wear. Air-dry naturally away from direct heat; do not bleach.",
      backViewHighlights: [
        "Reinforced heel counter collar preventing ankle slip during motion",
        "Rear reflective pull-tab & padded Achilles comfort cushion",
        "Sculpted rear midsole bevel absorbing initial heel-strike impact",
        "Multi-directional outsole tread pattern at heel edge for wet grip",
      ],
      structureLayers: [
        { name: "Breathable Upper", material: getSpec(specs, "Engineered Knit / Full-Grain Leather", "material"), purpose: "Airflow & snug adaptive wrap", color: "bg-indigo-500" },
        { name: "Comfort Insole", material: "Ortholite-Style Memory Foam", purpose: "Arch contour & odor control", color: "bg-emerald-500" },
        { name: "Energy Midsole", material: getSpec(specs, "Dual-Density EVA / PU Foam", "sole"), purpose: "Shock absorption & rebound", color: "bg-amber-500" },
        { name: "Traction Outsole", material: "High-Abrasion Vulcanized Rubber", purpose: "Multi-surface durability & grip", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Pattern Cutting & Weaving", detail: "Upper panels are knit or precision-cut for minimal waste and locked-in support." },
        { step: 2, title: "Midsole Foam Molding", detail: "Lightweight cushioning foam is heat-molded to deliver balanced bounce." },
        { step: 3, title: "Lasting & Heel Locking", detail: "Upper is stretched over an anatomical foot last and reinforced at the heel." },
        { step: 4, title: "Thermal Outsole Bonding", detail: "Rubber sole is pressed and cured for lasting bond strength in wet conditions." },
        { step: 5, title: "Pair Matching & QA", detail: "Checked for symmetry, clean stitching, exact sizing, and packed with tissue inserts." },
      ],
    };
  }

  if (cat.includes("fashion")) {
    return {
      materialsSummary: getSpec(specs, "Combed breathable cotton/linen blend with color-fast eco dyes", "material"),
      origin: `Tailored for ${brand} in ethically audited textile mills`,
      qualityStandard: "Pre-shrunk wash test, seam pull-strength & colorfastness grade 4+ QA",
      careInstructions: getSpec(specs, "Machine wash cold with similar colors. Line dry in shade; warm iron if needed.", "care"),
      backViewHighlights: [
        "Structured back yoke & clean double-needle shoulder seam finish",
        "Tagless heat-pressed neck label for irritation-free all-day wear",
        "Balanced hem drape ensuring neat tuck-in or untucked silhouette",
        "Reinforced bar-tack stress stitching at corners and vents",
      ],
      structureLayers: [
        { name: "Outer Weave Face", material: getSpec(specs, "Combed Cotton / Blended Twill", "material"), purpose: "Smooth drape & crisp visual finish", color: "bg-rose-500" },
        { name: "Breathable Inner Face", material: "Pre-Washed Soft Yarn Backing", purpose: "All-day skin comfort in humid weather", color: "bg-indigo-500" },
        { name: "Reinforced Seams", material: "Double-Needle Core-Spun Thread", purpose: "Zero fraying across repeated washes", color: "bg-amber-500" },
        { name: "Color-Lock Finish", material: "OEKO-TEX Low-Impact Dye", purpose: "Rich vibrancy without fading", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Long-Staple Yarn Selection", detail: "Spun from durable natural/blended fibers for softness and pill resistance." },
        { step: 2, title: "Eco Dyeing & Pre-Shrink", detail: "Fabric is dyed with low-water reactive pigments and pre-shrunk for stable sizing." },
        { step: 3, title: "Precision Pattern Cut", detail: "Laser-guided nesting maximizes cloth yield and ensures true-to-chart grading." },
        { step: 4, title: "Multi-Stitch Tailoring", detail: "Assembled with reinforced collars, flatlock seams, and clean buttonholes." },
        { step: 5, title: "Steam Finish & Fold", detail: "Inspected under bright lights for thread defects before neat poly-free folding." },
      ],
    };
  }

  if (cat.includes("groc")) {
    return {
      materialsSummary: getSpec(specs, "Selected natural ingredients sealed in food-grade barrier packaging", "weight", "quantity"),
      origin: `Sourced from ${brand} partner farms & certified food kitchens`,
      qualityStandard: "FSSAI food safety verified, batch-coded freshness & airtight seal check",
      careInstructions: getSpec(specs, "Store in a cool, dry place away from sunlight. Reseal tightly after each use.", "storage"),
      backViewHighlights: [
        "Complete Nutrition Facts table per 100g / serving size on rear panel",
        "Full ingredient list, allergen notice & vegetarian green-dot mark",
        "Batch code, manufacturing date & best-before freshness window",
        "Recyclable zip-lock / airtight barrier seal keeping aroma intact",
      ],
      structureLayers: [
        { name: "Outer Barrier Pack", material: "Moisture-Proof Food-Grade Pouch/Jar", purpose: "Blocks humidity, odor & UV light", color: "bg-emerald-500" },
        { name: "Freshness Inner Seal", material: "Induction Tamper-Evident Foil", purpose: "Locks natural flavor & hygiene", color: "bg-amber-500" },
        { name: "Pure Product Contents", material: `Authentic ${brand} Harvest / Blend`, purpose: "Consistent taste & nutrition", color: "bg-indigo-500" },
        { name: "Traceability Label", material: "Batch & Best-Before Print", purpose: "Full farm-to-shelf transparency", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Responsible Sourcing", detail: "Selected at peak harvest maturity from verified cooperative growers." },
        { step: 2, title: "Cleaning & Sorting", detail: "Optical & mechanical sorting removes impurities while keeping nutrients intact." },
        { step: 3, title: "Gentle Processing", detail: "Low-temperature drying, cold-pressing, or small-batch roasting preserves aroma." },
        { step: 4, title: "Lab Freshness Testing", detail: "Tested for moisture, purity, and microbiological food-safety compliance." },
        { step: 5, title: "Nitrogen-Flushed Sealing", detail: "Packed airtight to deliver farm-fresh quality right to your doorstep." },
      ],
    };
  }

  if (cat.includes("watch") || cat.includes("jewel")) {
    return {
      materialsSummary: getSpec(specs, "316L stainless steel, hardened mineral crystal & hypoallergenic polished finish", "material"),
      origin: `Finished by ${brand} master horology & craft workshops`,
      qualityStandard: "Water-resistance pressure check, plating thickness test & authenticity serial",
      careInstructions: "Wipe with a soft dry cloth after wear. Keep away from perfumes, chlorine, and harsh sprays.",
      backViewHighlights: [
        "Engraved case back with brand emblem, water-resistance rating & serial number",
        "Hypoallergenic smooth backing comfortable for sensitive skin all day",
        "Quick-release spring bar / precision clasp allowing effortless fit adjustment",
        "Corrosion-resistant brushed rear finishing resisting sweat & wear",
      ],
      structureLayers: [
        { name: "Crystal / Facet Face", material: "Scratch-Resistant Mineral Glass", purpose: "High clarity & daily impact defense", color: "bg-amber-500" },
        { name: "Movement / Setting", material: "Precision Quartz/Automatic Core", purpose: "Long-term accuracy & secure clasp", color: "bg-indigo-500" },
        { name: "Structural Case / Band", material: "316L Steel / Sterling Alloy", purpose: "Lustrous anti-tarnish strength", color: "bg-violet-500" },
        { name: "Protective Rear Plate", material: "Sealed Hypoallergenic Back", purpose: "Moisture seal & skin comfort", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Alloy Forging & Shaping", detail: "Surgical-grade metal blanks are stamped, lathed, and contoured seamlessly." },
        { step: 2, title: "Hand Polishing & Plating", detail: "Multi-stage buffing yields crisp brushed and mirror-reflective facets." },
        { step: 3, title: "Precision Setting / Assembly", detail: "Dials, hands, movements, or stones are mounted inside dust-free benches." },
        { step: 4, title: "Seal & Accuracy Test", detail: "Checked for clasp tension, pressure seal, and multi-day timekeeping drift." },
        { step: 5, title: "Vault Presentation Box", detail: "Placed inside velvet-lined rigid gift packaging with warranty card." },
      ],
    };
  }

  if (cat.includes("furn")) {
    return {
      materialsSummary: getSpec(specs, "Kiln-dried sustainable timber, engineered panels & low-VOC matte lacquer", "material"),
      origin: `Crafted for ${brand} using FSC-certified wood & reinforced hardware`,
      qualityStandard: "Load-bearing cycle test, termite-treatment & edge-rounding safety check",
      careInstructions: "Wipe with a lightly damp soft cloth and dry promptly. Use coasters under hot/wet items.",
      backViewHighlights: [
        "Finished rear backing board with flush wall-alignment clearance",
        "Anti-tip wall anchor brackets & concealed stainless steel fasteners",
        "Floor-protecting felt glides under legs preventing scratches",
        "Pre-drilled labeled joinery points for clean hassle-free assembly",
      ],
      structureLayers: [
        { name: "Surface Finish Coat", material: "Low-VOC Scratch-Guard Lacquer", purpose: "Spill resistance & warm satin tone", color: "bg-amber-500" },
        { name: "Primary Frame Core", material: getSpec(specs, "Kiln-Dried Solid / Engineered Wood", "material"), purpose: "High load stability & zero warp", color: "bg-teal-600" },
        { name: "Joinery Hardware", material: "Zinc-Plated Steel Dowels & Brackets", purpose: "Squeak-free structural strength", color: "bg-indigo-500" },
        { name: "Base Protection", material: "Non-Marking Floor Glides", purpose: "Silent move & tile/wood safety", color: "bg-slate-700" },
      ],
      howItsMade: [
        { step: 1, title: "Kiln-Drying & Seasoning", detail: "Timber is seasoned to optimal moisture levels to prevent seasonal warping." },
        { step: 2, title: "CNC Precision Joinery", detail: "Panels, mortises, and fastener holes are cut accurately for tight assembly." },
        { step: 3, title: "Sanding & Eco Lacquer", detail: "Smooth multi-grit sanding followed by matte child-safe protective coats." },
        { step: 4, title: "Load & Stability Audit", detail: "Tested for weight distribution, wobble, and edge smoothness." },
        { step: 5, title: "Corner-Guard Flat Pack", detail: "Foam-shielded heavy carton with labeled Allen tool kit inside." },
      ],
    };
  }

  // Electronics, Home & Kitchen, Beauty, Sports, Toys, Accessories, Automotive default
  return {
    materialsSummary: getSpec(specs, `Durable high-grade materials engineered by ${brand} for daily reliability`, "material", "build"),
    origin: `Manufactured & quality-verified for ${brand} certified distribution`,
    qualityStandard: "Multi-point durability, finish, safety compliance & authenticity check",
    careInstructions: "Wipe clean with a soft dry or slightly damp cloth. Store in a clean dry area when not in use.",
    backViewHighlights: [
      `Back/reverse panel stamped with ${brand} authenticity mark & compliance specs`,
      `Dimensions & balance: ${getSpec(specs, "Ergonomic everyday footprint", "dimension", "weight", "size")}`,
      "Reinforced rear seams, mounting points, or ventilation layout for longevity",
      "Smooth safe edges engineered for comfortable everyday handling",
    ],
    structureLayers: [
      { name: "Outer Protective Finish", material: getSpec(specs, "Impact-Resistant Matte Shell", "material"), purpose: "Scratch defense & sleek look", color: "bg-indigo-500" },
      { name: "Functional Core Unit", material: `${brand} Precision Component`, purpose: "Primary output & performance", color: "bg-emerald-500" },
      { name: "Ergonomic Support Layer", material: "Balanced Comfort & Seal Trim", purpose: "Easy grip & vibration damping", color: "bg-amber-500" },
      { name: "Base & Safety Plate", material: "Reinforced Anchor / Label Panel", purpose: "Stability & verified traceability", color: "bg-slate-700" },
    ],
    howItsMade: [
      { step: 1, title: "Material Specification", detail: `Selected certified inputs tested to match ${brand}'s safety and durability benchmarks.` },
      { step: 2, title: "Precision Molding & Forming", detail: "Core housings and key parts are accurately molded, cut, or blended." },
      { step: 3, title: "Controlled Assembly", detail: "Components are fitted with tight tolerance checks for consistent everyday feel." },
      { step: 4, title: "Safety & Finish Inspection", detail: "Each batch undergoes visual, performance, and warranty-grade QA testing." },
      { step: 5, title: "Protected Dispatch Packaging", detail: "Sealed in impact-safe packaging with care guide and authenticity info." },
    ],
  };
}
