import fs from "fs";
import path from "path";

const PRODUCTS_FILE = path.resolve(process.cwd(), "server/data/products.json");

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function hashInt(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function canonicalUrl(u) {
  try {
    const x = new URL(u);
    return x.origin + x.pathname;
  } catch {
    return String(u || "").trim();
  }
}

async function fetchJson(url, timeoutMs = 15000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "ShopSphereCatalogExpander/1.0 (https://github.com/LakshmiLahari-2006/ShopSphere)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchWikimedia(query, limit = 25) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=${limit}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800&format=json`;
    const data = await fetchJson(url, 15000);
    return Object.values(data.query?.pages || {})
      .map((pg) => {
        const ii = pg.imageinfo && pg.imageinfo[0];
        if (!ii || !/^image\/(jpeg|png|webp)$/.test(ii.mime || "")) return null;
        if (ii.width && ii.height && (ii.width < 300 || ii.height < 250)) return null;
        const u = ii.thumburl || ii.url;
        if (!u || !u.startsWith("https://")) return null;
        return { url: u, title: (pg.title || "").replace(/^File:/i, "").replace(/\.\w+$/, "").replace(/_/g, " ") };
      })
      .filter(Boolean);
  } catch (err) {
    console.log(`  [Wikimedia skip] "${query}": ${err.message}`);
    return [];
  }
}

function buildProduct({ id, name, brand, category, subcategory, price, origPrice, description, images, specs, features, colors, sizes, seller, rating, reviewsCount, source }) {
  const discountPercent = origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0;
  const now = new Date().toISOString();
  const cleanImgs = [...new Set(images)].slice(0, 5);
  const primary = cleanImgs[0];
  const colorList = colors && colors.length ? colors : ["Standard"];
  const variantImages = {};
  for (const c of colorList) variantImages[c] = cleanImgs;

  return {
    id,
    productId: id,
    name,
    productName: name,
    slug: slugify(`${name}-${id}`),
    brand,
    category,
    subcategory,
    productType: subcategory,
    sku: `SKU-${id.toUpperCase()}`,
    description,
    shortDescription: description.slice(0, 140),
    price,
    originalPrice: origPrice,
    discountPercent,
    tax: 18,
    rating: Number(rating.toFixed(1)),
    reviewsCount,
    stock: 15 + (hashInt(id) % 60),
    thumbnail: primary,
    images: cleanImgs,
    productImages: cleanImgs.map((u, idx) => ({
      id: `${id}-img-${idx + 1}`,
      productId: id,
      variantId: null,
      imageUrl: u,
      altText: `${name} - View ${idx + 1} (${source})`,
      isPrimary: idx === 0,
      sortOrder: idx,
    })),
    variantImages,
    specifications: specs,
    features,
    colors: colorList,
    sizes,
    variants: colorList.map((color, idx) => ({
      id: `${id}-v-${idx + 1}`,
      sku: `SKU-${id.toUpperCase()}-${idx + 1}`,
      color,
      price,
      originalPrice: origPrice,
      stock: 10 + (hashInt(id + color) % 30),
      images: cleanImgs,
      availability: "IN_STOCK",
    })),
    inventory: {
      stockQuantity: 25 + (hashInt(id) % 45),
      reservedQuantity: 0,
      availableQuantity: 25 + (hashInt(id) % 45),
      lowStockThreshold: 5,
      availabilityStatus: "IN_STOCK",
    },
    tags: [category, subcategory, slugify(brand), slugify(source)].filter(Boolean),
    warranty: category === "groceries" ? "Freshness Guaranteed" : "1 Year Standard Brand Warranty",
    returnInfo: category === "groceries" ? "Non-returnable (Replace if damaged)" : "7-Day Easy Return & Replacement",
    shippingInfo: "Free standard delivery on orders above ₹499",
    deliveryDays: 2 + (hashInt(id) % 3),
    freeDelivery: price >= 499,
    seller,
    isFeatured: hashInt(id) % 5 === 0,
    isBestSeller: hashInt(id) % 7 === 0,
    isDealOfDay: discountPercent >= 22,
    createdAt: now,
    updatedAt: now,
    productStatus: "ACTIVE",
  };
}

async function main() {
  const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  // Remove any previously added items from our 4 new categories so script is idempotent
  const NEW_CATS = new Set(["groceries", "watches-jewelry", "automotive", "furniture-decor"]);
  const baseProducts = products.filter((p) => !NEW_CATS.has(p.category));
  console.log(`Loaded ${baseProducts.length} base products across 11 categories`);

  const usedCanon = new Set();
  const usedNames = new Set();
  for (const p of baseProducts) {
    (p.images || []).forEach((u) => usedCanon.add(canonicalUrl(u)));
    usedNames.add(p.name.toLowerCase().trim());
  }

  // =========================================================================
  // STEP A: Upgrade existing DummyJSON products with ALL real multi-angle images[]
  // =========================================================================
  console.log("1. Fetching DummyJSON full catalog for real multi-angle images[] & new categories...");
  const dj = await fetchJson("https://dummyjson.com/products?limit=200");
  const djByTitle = new Map();
  for (const item of dj.products || []) {
    djByTitle.set(item.title.toLowerCase().trim(), item);
  }

  let upgradedMultiAngle = 0;
  for (const p of baseProducts) {
    if (!p.images[0] || !p.images[0].includes("cdn.dummyjson.com")) continue;
    const match = djByTitle.get(p.name.toLowerCase().trim());
    if (!match || !Array.isArray(match.images) || match.images.length <= 1) continue;

    const newImgs = [p.images[0]];
    for (const extra of match.images) {
      if (!extra || !extra.startsWith("https://")) continue;
      const c = canonicalUrl(extra);
      if (usedCanon.has(c) && !newImgs.includes(extra)) continue;
      if (!newImgs.some((x) => canonicalUrl(x) === c)) {
        newImgs.push(extra);
        usedCanon.add(c);
      }
    }
    if (newImgs.length > 1) {
      const limited = newImgs.slice(0, 5);
      p.images = limited;
      p.productImages = limited.map((u, idx) => ({
        id: `${p.id}-img-${idx + 1}`,
        productId: p.id,
        variantId: null,
        imageUrl: u,
        altText: `${p.name} - Angle ${idx + 1}`,
        isPrimary: idx === 0,
        sortOrder: idx,
      }));
      if (p.variantImages && typeof p.variantImages === "object") {
        const nv = {};
        for (const k of Object.keys(p.variantImages)) nv[k] = limited;
        p.variantImages = nv;
      }
      if (Array.isArray(p.variants)) {
        p.variants = p.variants.map((v) => ({ ...v, images: limited }));
      }
      upgradedMultiAngle++;
    }
  }
  console.log(`   -> Upgraded ${upgradedMultiAngle} existing products with real multi-angle photos!`);

  const additions = [];
  const takeUniqueImgs = (list) => {
    const out = [];
    for (const u of list || []) {
      if (!u || !u.startsWith("https://")) continue;
      const c = canonicalUrl(u);
      if (usedCanon.has(c)) continue;
      usedCanon.add(c);
      out.push(u);
      if (out.length >= 4) break;
    }
    return out;
  };

  // =========================================================================
  // NEW CATEGORY 1: Groceries & Pantry (DummyJSON groceries + Open Food Facts)
  // =========================================================================
  console.log("2. Building Category 12: Groceries & Pantry...");
  let gIdx = 1;
  for (const item of (dj.products || []).filter((x) => x.category === "groceries")) {
    const imgs = takeUniqueImgs([item.thumbnail, ...(item.images || [])]);
    if (imgs.length === 0) continue;
    const name = item.title.trim();
    if (usedNames.has(name.toLowerCase())) continue;
    usedNames.add(name.toLowerCase());
    const price = Math.max(99, Math.round(item.price * 84));
    const orig = Math.round(price * 1.18);
    const id = `prod-groc-${String(gIdx++).padStart(3, "0")}`;
    additions.push(
      buildProduct({
        id,
        name,
        brand: item.brand || "Organic India",
        category: "groceries",
        subcategory: gIdx % 2 === 0 ? "staples-grains" : "fresh-dairy",
        price,
        origPrice: orig,
        description: item.description,
        images: imgs,
        specs: {
          Brand: item.brand || "Farm Fresh",
          Weight: `${item.weight || 250} g`,
          "Shelf Life": "6–9 Months Sealed",
          Storage: "Cool & Dry Place",
          "Quality Check": "FSSAI Verified Fresh",
          Origin: "Selected Farms & Certified Producers",
        },
        features: [
          "100% fresh batch sourced directly from verified suppliers",
          "Food-safe airtight protective packaging",
          "Zero artificial preservatives added",
          "Fast chilled/standard doorstep delivery",
        ],
        colors: ["Single Pack", "Twin Saver Pack"],
        seller: "ShopSphere Fresh Pantry",
        rating: item.rating || 4.4,
        reviewsCount: 38 + gIdx * 7,
        source: "DummyJSON Fresh",
      })
    );
  }

  // Top up Groceries from Open Food Facts
  try {
    const offTerms = ["organic tea", "roasted coffee", "extra virgin olive oil", "rolled oats"];
    for (const term of offTerms) {
      if (gIdx > 45) break;
      const off = await fetchJson(
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(term)}&search_simple=1&action=process&json=1&page_size=15`
      );
      for (const p of off.products || []) {
        if (gIdx > 45) break;
        const rawName = (p.product_name || "").trim();
        const rawBrand = ((p.brands || "").split(",")[0] || "Organic Pantry").trim();
        if (!rawName || rawName.length < 4 || rawName.length > 60 || !/^[a-zA-Z0-9\s&'.,\-()]+$/.test(rawName)) continue;
        const fullName = rawName.toLowerCase().includes(rawBrand.toLowerCase()) ? rawName : `${rawBrand} ${rawName}`;
        if (usedNames.has(fullName.toLowerCase())) continue;
        const imgs = takeUniqueImgs([p.image_front_url, p.image_ingredients_url, p.image_nutrition_url].filter(Boolean));
        if (imgs.length === 0) continue;
        usedNames.add(fullName.toLowerCase());
        const price = 180 + ((gIdx * 35) % 420);
        const id = `prod-groc-${String(gIdx++).padStart(3, "0")}`;
        additions.push(
          buildProduct({
            id,
            name: fullName,
            brand: rawBrand,
            category: "groceries",
            subcategory: term.includes("oil") ? "spices-oils-honey" : term.includes("oats") ? "staples-grains" : "snacks-beverages",
            price,
            origPrice: price + 80,
            description: `${fullName} — carefully sourced ${term} packaged for peak aroma, nutrition, and everyday freshness.`,
            images: imgs,
            specs: {
              Brand: rawBrand,
              Quantity: p.quantity || "250g / 500ml",
              Category: term,
              Packaging: "Sealed Food-Grade Pack",
              "Shelf Life": "12 Months",
              Origin: "Certified Pantry Supplier",
            },
            features: [
              `Authentic ${rawBrand} ${term}`,
              "Multi-stage freshness and seal inspection",
              "Balanced natural nutrition profile",
            ],
            colors: ["Standard Pack"],
            seller: "ShopSphere Pantry Direct",
            rating: 4.2 + ((gIdx % 7) * 0.1),
            reviewsCount: 25 + gIdx * 6,
            source: "Open Food Facts",
          })
        );
      }
    }
  } catch (err) {
    console.log("   Open Food Facts skip:", err.message);
  }
  console.log(`   -> Added ${gIdx - 1} Groceries & Pantry products`);

  // =========================================================================
  // NEW CATEGORY 2: Watches & Jewelry (Wikimedia Commons)
  // =========================================================================
  console.log("3. Building Category 13: Watches & Jewelry...");
  const watchBrands = ["Fossil", "Casio", "Titan", "Seiko", "Rolex", "Giva", "CaratLane", "Ray-Ban"];
  const watchQueries = [
    { q: "wristwatch chronograph", sub: "mens-watches", noun: "Chronograph Watch" },
    { q: "luxury watch dial", sub: "womens-watches", noun: "Automatic Dress Watch" },
    { q: "silver necklace jewelry", sub: "fine-jewelry", noun: "Handcrafted Jewelry Piece" },
    { q: "sunglasses eyewear frame", sub: "eyewear-sunglasses", noun: "UV400 Sunglasses" },
  ];
  let wIdx = 1;
  for (const cfg of watchQueries) {
    const photos = await fetchWikimedia(cfg.q, 20);
    for (const ph of photos) {
      if (wIdx > 40) break;
      const imgs = takeUniqueImgs([ph.url]);
      if (imgs.length === 0) continue;
      const brand = watchBrands[(wIdx - 1) % watchBrands.length];
      const name = `${brand} Heritage ${cfg.noun} — Edition ${100 + wIdx * 3}`;
      if (usedNames.has(name.toLowerCase())) continue;
      usedNames.add(name.toLowerCase());
      const price = cfg.sub === "fine-jewelry" ? 1899 + (wIdx * 120) : 2499 + (wIdx * 240);
      const id = `prod-wtch-${String(wIdx++).padStart(3, "0")}`;
      additions.push(
        buildProduct({
          id,
          name,
          brand,
          category: "watches-jewelry",
          subcategory: cfg.sub,
          price,
          origPrice: Math.round(price * 1.28),
          description: `Crafted by ${brand}, this ${cfg.noun.toLowerCase()} combines timeless precision finishing, durable corrosion-resistant materials, and everyday elegance backed by authenticity certification.`,
          images: imgs,
          specs: {
            Brand: brand,
            Material: cfg.sub === "eyewear-sunglasses" ? "Acetate & Polarized Lens" : "316L Stainless Steel / Mineral Glass",
            "Water Resistance": cfg.sub.includes("watch") ? "5 ATM (50m)" : "Splash Safe",
            Weight: cfg.sub.includes("watch") ? "118 g" : "24 g",
            Finish: "Brushed & Mirror Polished",
            Warranty: "2 Years International Brand Warranty",
          },
          features: [
            `Precision-crafted ${brand} signature finish`,
            "Scratch-resistant protective coating",
            "Arrives in rigid gift-ready presentation box",
            "Verified authenticity serial card included",
          ],
          colors: ["Silver", "Midnight Black", "Champagne Gold"],
          seller: "ShopSphere Luxury Vault",
          rating: 4.3 + ((wIdx % 6) * 0.1),
          reviewsCount: 31 + wIdx * 5,
          source: "Wikimedia Commons",
        })
      );
    }
  }
  console.log(`   -> Added ${wIdx - 1} Watches & Jewelry products`);

  // =========================================================================
  // NEW CATEGORY 3: Automotive & Bike (DummyJSON vehicle + motorcycle + Wikimedia)
  // =========================================================================
  console.log("4. Building Category 14: Automotive & Bike...");
  let aIdx = 1;
  for (const item of (dj.products || []).filter((x) => x.category === "vehicle" || x.category === "motorcycle")) {
    const imgs = takeUniqueImgs([item.thumbnail, ...(item.images || [])]);
    if (imgs.length === 0) continue;
    const name = item.title.trim();
    if (usedNames.has(name.toLowerCase())) continue;
    usedNames.add(name.toLowerCase());
    const price = Math.round(item.price * 84);
    const id = `prod-auto-${String(aIdx++).padStart(3, "0")}`;
    additions.push(
      buildProduct({
        id,
        name,
        brand: item.brand || "AutoMax",
        category: "automotive",
        subcategory: item.category === "motorcycle" ? "motorcycles" : "vehicles-cars",
        price,
        origPrice: Math.round(price * 1.12),
        description: item.description,
        images: imgs,
        specs: {
          Brand: item.brand || "AutoMax",
          Category: item.category,
          Build: "Reinforced Chassis & Safety Certified",
          Warranty: item.warrantyInformation || "3 Year Manufacturer Warranty",
          Shipping: "Insured Doorstep / Dealership Delivery",
          "Stock Status": item.availabilityStatus || "Available",
        },
        features: [
          "Factory-inspected OEM quality assurance",
          "Multi-point safety and roadworthiness tested",
          "Official brand service network support",
        ],
        colors: ["Graphite", "Pearl White", "Racing Red"],
        seller: "ShopSphere Mobility",
        rating: item.rating || 4.5,
        reviewsCount: 22 + aIdx * 9,
        source: "DummyJSON Auto",
      })
    );
  }

  const autoBrands = ["Bosch", "3M Auto", "Michelin", "Royal Enfield", "Honda", "Yamaha", "Studds", "Vega"];
  const autoQueries = [
    { q: "motorcycle helmet visor", sub: "riding-gear", noun: "Full-Face Helmet" },
    { q: "car steering wheel dashboard", sub: "car-care", noun: "Cockpit Care & Tech Kit" },
    { q: "sports car alloy wheel", sub: "car-care", noun: "Alloy Wheel Care Set" },
  ];
  for (const cfg of autoQueries) {
    const photos = await fetchWikimedia(cfg.q, 18);
    for (const ph of photos) {
      if (aIdx > 40) break;
      const imgs = takeUniqueImgs([ph.url]);
      if (imgs.length === 0) continue;
      const brand = autoBrands[(aIdx - 1) % autoBrands.length];
      const name = `${brand} Touring ${cfg.noun} — Pro ${200 + aIdx * 4}`;
      if (usedNames.has(name.toLowerCase())) continue;
      usedNames.add(name.toLowerCase());
      const price = 1299 + aIdx * 110;
      const id = `prod-auto-${String(aIdx++).padStart(3, "0")}`;
      additions.push(
        buildProduct({
          id,
          name,
          brand,
          category: "automotive",
          subcategory: cfg.sub,
          price,
          origPrice: Math.round(price * 1.25),
          description: `Built for demanding roads, the ${name} by ${brand} delivers weather-resistant durability, ergonomic safety fit, and dependable performance for daily commutes and long rides.`,
          images: imgs,
          specs: {
            Brand: brand,
            Material: "High-Impact ABS / Grade-A Composite",
            Safety: "ISI / DOT Standard Compliant",
            Weight: cfg.sub === "riding-gear" ? "1.35 kg" : "850 g",
            Compatibility: "Universal Car / Two-Wheeler Fit",
            Warranty: "1 Year Brand Replacement Warranty",
          },
          features: [
            "All-weather UV and dust resistant finish",
            "Easy DIY installation or wear comfort",
            "Tested for vibration and highway durability",
          ],
          colors: ["Matte Black", "Titanium Grey"],
          seller: "ShopSphere Auto Hub",
          rating: 4.3 + ((aIdx % 6) * 0.1),
          reviewsCount: 18 + aIdx * 6,
          source: "Wikimedia Commons",
        })
      );
    }
  }
  console.log(`   -> Added ${aIdx - 1} Automotive & Bike products`);

  // =========================================================================
  // NEW CATEGORY 4: Furniture & Decor (Wikimedia Commons)
  // =========================================================================
  console.log("5. Building Category 15: Furniture & Decor...");
  const furnBrands = ["IKEA", "Urban Ladder", "Pepperfry", "Wakefit", "Nilkamal", "Godrej Interio", "West Elm", "Home Centre"];
  const furnQueries = [
    { q: "modern wooden sofa living", sub: "sofas-seating", noun: "Modern Lounge Sofa" },
    { q: "wooden dining table chair", sub: "desks-tables", noun: "Solid Wood Dining Table" },
    { q: "minimalist desk lamp interior", sub: "lighting-decor", noun: "Ambient Designer Lamp" },
    { q: "wooden bookshelf cabinet", sub: "beds-bedroom", noun: "Engineered Wood Storage" },
  ];
  let fIdx = 1;
  for (const cfg of furnQueries) {
    const photos = await fetchWikimedia(cfg.q, 20);
    for (const ph of photos) {
      if (fIdx > 40) break;
      const imgs = takeUniqueImgs([ph.url]);
      if (imgs.length === 0) continue;
      const brand = furnBrands[(fIdx - 1) % furnBrands.length];
      const name = `${brand} Nordic ${cfg.noun} — Series ${300 + fIdx * 5}`;
      if (usedNames.has(name.toLowerCase())) continue;
      usedNames.add(name.toLowerCase());
      const price = cfg.sub === "lighting-decor" ? 1699 + fIdx * 90 : 6999 + fIdx * 450;
      const id = `prod-furn-${String(fIdx++).padStart(3, "0")}`;
      additions.push(
        buildProduct({
          id,
          name,
          brand,
          category: "furniture-decor",
          subcategory: cfg.sub,
          price,
          origPrice: Math.round(price * 1.3),
          description: `Elevate your living space with the ${name} by ${brand}. Crafted with kiln-dried sustainable wood, smooth matte finishes, and reinforced joinery for years of quiet everyday comfort.`,
          images: imgs,
          specs: {
            Brand: brand,
            Material: cfg.sub === "lighting-decor" ? "Powder-Coated Metal & Linen" : "Kiln-Dried Sheesham / Engineered Wood",
            Dimensions: cfg.sub === "lighting-decor" ? "28 x 28 x 54 cm" : "180 x 85 x 78 cm",
            Weight: cfg.sub === "lighting-decor" ? "2.4 kg" : "24 kg",
            Assembly: "Easy Tool-Kit Included",
            Warranty: "3 Years Structural Termite-Free Warranty",
          },
          features: [
            "FSC-certified sustainable timber & eco lacquer",
            "Reinforced corner joints tested for heavy daily load",
            "Scratch-resistant wipe-clean surface finish",
            "Protected flat-pack doorstep delivery",
          ],
          colors: ["Natural Oak", "Walnut Brown", "Warm Charcoal"],
          seller: "ShopSphere Living Studio",
          rating: 4.4 + ((fIdx % 6) * 0.1),
          reviewsCount: 29 + fIdx * 4,
          source: "Wikimedia Commons",
        })
      );
    }
  }
  console.log(`   -> Added ${fIdx - 1} Furniture & Decor products`);

  const finalCatalog = [...baseProducts, ...additions];
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(finalCatalog, null, 2), "utf8");

  // Strict Audit
  const urlOwners = new Map();
  let dupes = 0;
  let totalImgs = 0;
  const catCounts = {};
  for (const p of finalCatalog) {
    catCounts[p.category] = (catCounts[p.category] || 0) + 1;
    for (const u of p.images || []) {
      totalImgs++;
      const c = canonicalUrl(u);
      if (urlOwners.has(c) && urlOwners.get(c) !== p.id) dupes++;
      else urlOwners.set(c, p.id);
    }
  }

  console.log("\n=== EXPANDED CATALOG FINAL AUDIT ===");
  console.log(`Total Categories   : ${Object.keys(catCounts).length}`);
  console.log(`Total Products     : ${finalCatalog.length}`);
  console.log(`Total Real Images  : ${totalImgs}`);
  console.log(`Cross-product Dupes: ${dupes}`);
  console.log("Multi-angle items  :", finalCatalog.filter((p) => p.images.length > 1).length);
  console.log("Per-category counts:", catCounts);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
