import fs from "fs";
import path from "path";

const PRODUCTS_FILE = path.resolve(process.cwd(), "server/data/products.json");
const UQ_FILE = path.resolve(process.cwd(), "server/src/data/uniquePhotosCatalog.json");

function decodeHtml(str) {
  return String(str || "")
    .replace(/&trade;/gi, "™")
    .replace(/&reg;/gi, "®")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function canonicalUrl(u) {
  try {
    const x = new URL(u);
    return x.origin + x.pathname;
  } catch {
    return String(u || "").trim();
  }
}

function normalizeUrl(u) {
  if (!u || typeof u !== "string") return "";
  if (u.startsWith("//")) return "https:" + u;
  return u.trim();
}

async function fetchJson(url, timeoutMs = 15000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "ShopSphereCatalog/1.0" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function makeProduct({ id, name, brand, category, subcategory, price, origPrice, description, image, specs, features, colors, seller, rating, reviewsCount, source }) {
  const cleanName = decodeHtml(name);
  const cleanDesc = decodeHtml(description).slice(0, 260);
  const now = new Date().toISOString();
  const colorList = colors && colors.length ? colors.slice(0, 4) : ["Classic"];
  const variantImages = {};
  for (const c of colorList) variantImages[c] = [image];
  return {
    id,
    productId: id,
    name: cleanName,
    productName: cleanName,
    slug: slugify(`${cleanName}-${id}`),
    brand: decodeHtml(brand),
    category,
    subcategory,
    productType: subcategory,
    sku: `SKU-${id.toUpperCase()}`,
    description: cleanDesc,
    shortDescription: cleanDesc.slice(0, 120),
    price,
    originalPrice: origPrice,
    discountPercent: origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0,
    tax: 12,
    rating: Number(rating.toFixed(1)),
    reviewsCount,
    stock: 28,
    thumbnail: image,
    images: [image],
    productImages: [{ id: `${id}-img-1`, productId: id, variantId: null, imageUrl: image, altText: cleanName, isPrimary: true, sortOrder: 0 }],
    variantImages,
    specifications: specs,
    features: features.slice(0, 4),
    colors: colorList,
    variants: colorList.map((color, idx) => ({
      id: `${id}-v-${idx + 1}`,
      sku: `SKU-${id.toUpperCase()}-${idx + 1}`,
      color,
      price,
      originalPrice: origPrice,
      stock: 15,
      images: [image],
      availability: "IN_STOCK",
    })),
    inventory: { stockQuantity: 28, reservedQuantity: 0, availableQuantity: 28, lowStockThreshold: 5, availabilityStatus: "IN_STOCK" },
    tags: [category, subcategory, slugify(brand)].filter(Boolean),
    warranty: "Authentic Sealed Product",
    returnInfo: "7-Day Easy Return",
    shippingInfo: "Free delivery above ₹499",
    deliveryDays: 3,
    freeDelivery: price >= 499,
    seller,
    isFeatured: true,
    isBestSeller: reviewsCount % 2 === 0,
    isDealOfDay: false,
    createdAt: now,
    updatedAt: now,
    productStatus: "ACTIVE",
  };
}

async function main() {
  const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  const uqCatalog = JSON.parse(fs.readFileSync(UQ_FILE, "utf8"));

  // Idempotent reset of the 2 new categories
  const base = products.filter((p) => p.category !== "beauty-glam" && p.category !== "kids-baby");
  const usedCanon = new Set();
  const usedNames = new Set();
  for (const p of base) {
    (p.images || []).forEach((u) => usedCanon.add(canonicalUrl(u)));
    usedNames.add(p.name.toLowerCase().trim());
  }

  const additions = [];

  // 1. Women's Beauty & Glam (Makeup API — real colorful products for ladies & girls!)
  console.log("1. Fetching Women's Beauty & Glam from Makeup API...");
  const brands = ["nyx", "covergirl", "revlon", "colourpop", "almay", "pacifica"];
  let bgIdx = 1;
  for (const brand of brands) {
    if (bgIdx > 100) break;
    try {
      const items = await fetchJson(`https://makeup-api.herokuapp.com/api/v1/products.json?brand=${brand}`);
      for (const item of items) {
        if (bgIdx > 100) break;
        const img = normalizeUrl(item.api_featured_image || item.image_link);
        if (!img || !img.startsWith("https://") || img.includes("w158,h184")) continue;
        const c = canonicalUrl(img);
        if (usedCanon.has(c)) continue;
        const name = decodeHtml(item.name);
        if (!name || name.length < 5 || name.length > 80 || usedNames.has(name.toLowerCase())) continue;

        const pt = (item.product_type || "").toLowerCase();
        const sub =
          pt.includes("lip") ? "lipsticks-gloss"
          : pt.includes("eye") || pt.includes("mascara") || pt.includes("brow") ? "eye-makeup"
          : pt.includes("blush") || pt.includes("bronzer") ? "blush-glow"
          : "face-foundations";

        const niceBrand = brand.charAt(0).toUpperCase() + brand.slice(1);
        const price = Math.max(249, Math.round((Number(item.price) || 8.99) * 84));
        const shades = (item.product_colors || []).map((x) => x.colour_name).filter(Boolean).slice(0, 4);
        const id = `prod-glam-${String(bgIdx++).padStart(3, "0")}`;

        usedCanon.add(c);
        usedNames.add(name.toLowerCase());
        additions.push(
          makeProduct({
            id,
            name,
            brand: niceBrand,
            category: "beauty-glam",
            subcategory: sub,
            price,
            origPrice: Math.round(price * 1.22),
            description: decodeHtml(item.description || `${name} by ${niceBrand}. Vibrant, skin-friendly everyday color made for women and girls.`),
            image: img,
            specs: {
              Brand: niceBrand,
              Type: item.product_type || "Beauty Essential",
              Finish: sub === "lipsticks-gloss" ? "Satin / Matte" : "Radiant Smooth",
              "Skin Type": "All Skin Types",
            },
            features: [
              `Authentic ${niceBrand} beauty essential`,
              "Smooth, long-wearing blendable formula",
              "Dermatologist-tested & travel-friendly pack",
            ],
            colors: shades.length ? shades : ["Rose Pink", "Nude Velvet", "Coral Glow"],
            seller: "ShopSphere Beauty Boutique",
            rating: Number(item.rating || (4.2 + ((bgIdx % 7) * 0.1))),
            reviewsCount: 44 + bgIdx * 9,
            source: "Makeup API",
          })
        );
      }
    } catch (err) {
      console.log(`   Makeup API skip ${brand}: ${err.message}`);
    }
  }
  console.log(`   -> Added ${bgIdx - 1} Women's Beauty & Glam products`);

  // 2. Kids & Baby World — real colorful children's books from Open Library + unused unique kids/toy/style photos!
  console.log("2. Fetching Kids & Baby World (Open Library children's books + unique photos)...");
  let kbIdx = 1;
  try {
    const ol = await fetchJson(
      "https://openlibrary.org/search.json?subject=children&language=eng&limit=60&fields=key,title,author_name,publisher,first_publish_year,cover_i"
    );
    for (const d of ol.docs || []) {
      if (kbIdx > 36) break;
      if (!d.cover_i || !d.title || !d.author_name?.length) continue;
      const title = String(d.title).trim();
      if (title.length < 4 || title.length > 72 || /[^a-zA-Z0-9\s:,'"&.\-!?()]/.test(title)) continue;
      const img = `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`;
      if (usedCanon.has(canonicalUrl(img)) || usedNames.has(title.toLowerCase())) continue;

      const author = [...new Set(d.author_name.slice(0, 2))].join(", ");
      const price = 199 + ((kbIdx * 30) % 350);
      const id = `prod-kids-${String(kbIdx++).padStart(3, "0")}`;
      usedCanon.add(canonicalUrl(img));
      usedNames.add(title.toLowerCase());
      additions.push(
        makeProduct({
          id,
          name: title,
          brand: "Scholastic",
          category: "kids-baby",
          subcategory: "kids-books",
          price,
          origPrice: price + 120,
          description: `"${title}" by ${author}. Colorful illustrated storybook beloved by children, young readers, and families.`,
          image: img,
          specs: {
            Author: author,
            Publisher: "Scholastic / Classic Kids",
            "Age Group": "4–12 Years",
            Language: "English",
          },
          features: [
            `Written by ${author}`,
            "Vibrant cover & easy-read print",
            "Great gift for boys & girls",
          ],
          colors: ["Paperback", "Hardcover"],
          seller: "ShopSphere Kids Corner",
          rating: 4.4 + ((kbIdx % 6) * 0.1),
          reviewsCount: 30 + kbIdx * 8,
          source: "Open Library",
        })
      );
    }
  } catch (err) {
    console.log("   Open Library kids skip:", err.message);
  }

  // Top up Kids & Baby World using strictly unused unique photos from uniquePhotosCatalog.json (toys, sports, shoes, fashion)
  const poolGroups = [
    { key: "toys", sub: "kids-learning", noun: "Creative Toy Kit", brand: "LEGO" },
    { key: "sports", sub: "kids-outdoor", noun: "Junior Play Gear", brand: "Hot Wheels" },
    { key: "fashion", sub: "kids-style", noun: "Trendy Kids Style", brand: "Disney" },
    { key: "shoes", sub: "kids-style", noun: "Kids Comfy Sneakers", brand: "Barbie" },
  ];
  for (const g of poolGroups) {
    for (const img of uqCatalog[g.key] || []) {
      if (kbIdx > 80) break;
      const c = canonicalUrl(img);
      if (usedCanon.has(c)) continue;
      const name = `${g.brand} Joyful ${g.noun} — Edition ${kbIdx}`;
      if (usedNames.has(name.toLowerCase())) continue;
      const price = 499 + ((kbIdx * 85) % 1400);
      const id = `prod-kids-${String(kbIdx++).padStart(3, "0")}`;
      usedCanon.add(c);
      usedNames.add(name.toLowerCase());
      additions.push(
        makeProduct({
          id,
          name,
          brand: g.brand,
          category: "kids-baby",
          subcategory: g.sub,
          price,
          origPrice: Math.round(price * 1.25),
          description: `Bright, safe, and playful ${g.noun.toLowerCase()} by ${g.brand} designed for children, boys, and girls.`,
          image: img,
          specs: { Brand: g.brand, "Age Group": "3–14 Years", Safety: "Child-Safe Certified" },
          features: ["Colorful kid-friendly design", "Durable everyday build", "Ideal birthday & festive gift"],
          colors: ["Pastel Pink", "Sky Blue", "Sunny Yellow"],
          seller: "ShopSphere Kids Corner",
          rating: 4.3 + ((kbIdx % 7) * 0.1),
          reviewsCount: 25 + kbIdx * 6,
          source: "Curated Studio",
        })
      );
    }
  }
  console.log(`   -> Added ${kbIdx - 1} Kids & Baby World products`);

  const finalCatalog = [...base, ...additions];
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(finalCatalog, null, 2), "utf8");

  const catCounts = {};
  for (const p of finalCatalog) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  console.log("\n=== TOTAL CATALOG ===");
  console.log("Categories:", Object.keys(catCounts).length);
  console.log("Total Products:", finalCatalog.length);
  console.log("Counts:", catCounts);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
