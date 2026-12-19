import fs from "fs";
import path from "path";

const PRODUCTS_FILE = path.resolve(process.cwd(), "server/data/products.json");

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

function normalizeUrl(u) {
  if (!u || typeof u !== "string") return "";
  if (u.startsWith("//")) return "https:" + u;
  return u.trim();
}

async function fetchJson(url, timeoutMs = 15000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "ShopSphereCatalogDiversifier/1.0 (https://github.com/LakshmiLahari-2006/ShopSphere)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function applyImageAndMeta(p, { name, brand, description, shortDescription, image, sourceLabel, usedUrls, usedNames, usedSlugs }) {
  const cleanName = decodeHtml(name);
  const cleanUrl = normalizeUrl(image);
  if (!cleanName || !cleanUrl || !cleanUrl.startsWith("https://")) return false;
  if (usedUrls.has(cleanUrl)) return false;

  let finalName = cleanName;
  if (usedNames.has(finalName.toLowerCase())) {
    finalName = `${cleanName} (${brand || p.brand})`;
  }
  if (usedNames.has(finalName.toLowerCase())) return false;

  const oldUrl = p.images[0];
  usedUrls.delete(oldUrl);
  usedNames.delete(p.name.toLowerCase());

  p.name = finalName;
  p.productName = finalName;
  if (brand) p.brand = decodeHtml(brand);
  if (description) p.description = decodeHtml(description);
  if (shortDescription) p.shortDescription = decodeHtml(shortDescription).slice(0, 140);
  else if (description) p.shortDescription = decodeHtml(description).slice(0, 140);

  let slug = slugify(`${finalName}-${p.id.split("-").pop()}`) || p.id;
  while (usedSlugs.has(slug)) slug = `${slug}-x`;
  usedSlugs.add(slug);
  p.slug = slug;

  p.thumbnail = cleanUrl;
  p.images = [cleanUrl];
  p.productImages = [
    {
      id: `${p.id}-img-1`,
      productId: p.id,
      variantId: null,
      imageUrl: cleanUrl,
      altText: `${finalName} - ${sourceLabel} Product Photo`,
      isPrimary: true,
      sortOrder: 0,
    },
  ];
  if (p.variantImages && typeof p.variantImages === "object") {
    const nv = {};
    for (const k of Object.keys(p.variantImages)) nv[k] = [cleanUrl];
    p.variantImages = nv;
  }
  if (Array.isArray(p.variants)) {
    p.variants = p.variants.map((v) => ({ ...v, images: [cleanUrl] }));
  }

  usedUrls.add(cleanUrl);
  usedNames.add(finalName.toLowerCase());
  return true;
}

async function fetchOpenverseImages(query, count = 20) {
  try {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${count}`;
    const data = await fetchJson(url, 12000);
    return (data.results || [])
      .filter((r) => {
        const u = normalizeUrl(r.url);
        if (!u.startsWith("https://")) return false;
        if (r.width && r.width < 350) return false;
        return /staticflickr\.com|wikimedia\.org|unsplash\.com|pexels\.com/i.test(u);
      })
      .map((r) => ({
        url: normalizeUrl(r.url),
        title: decodeHtml(r.title || ""),
        source: r.source || "openverse",
      }));
  } catch (err) {
    console.log(`  [Openverse skip] "${query}": ${err.message}`);
    return [];
  }
}

async function fetchWikimediaImages(query, count = 15) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=${count}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800&format=json`;
    const data = await fetchJson(url, 12000);
    const pages = Object.values(data.query?.pages || {});
    return pages
      .map((pg) => {
        const ii = pg.imageinfo && pg.imageinfo[0];
        if (!ii || !ii.mime || !/^image\/(jpeg|png|webp)$/.test(ii.mime)) return null;
        const u = normalizeUrl(ii.thumburl || ii.url);
        if (!u || !u.startsWith("https://")) return null;
        return { url: u, title: decodeHtml(pg.title || "").replace(/^File:/i, "").replace(/\.\w+$/, "") };
      })
      .filter(Boolean);
  } catch (err) {
    console.log(`  [Wikimedia skip] "${query}": ${err.message}`);
    return [];
  }
}

async function main() {
  const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  const usedUrls = new Set(products.map((p) => p.images[0]));
  const usedNames = new Set(products.map((p) => p.name.toLowerCase()));
  const usedSlugs = new Set(products.map((p) => p.slug));

  const isAlreadyExternalReal = (p) => {
    const u = p.images[0] || "";
    return u.includes("covers.openlibrary.org") || u.includes("cdn.dummyjson.com");
  };

  // =====================================================================
  // SOURCE 1: FakeStoreAPI (20 real products: electronics, fashion, accessories)
  // =====================================================================
  console.log("1. Fetching FakeStoreAPI...");
  let fsApplied = 0;
  try {
    const fakeItems = await fetchJson("https://fakestoreapi.com/products");
    const fsTargets = {
      electronics: products.filter((p) => p.category === "electronics" && !isAlreadyExternalReal(p)),
      fashion: products.filter((p) => p.category === "fashion" && !isAlreadyExternalReal(p)),
      accessories: products.filter((p) => p.category === "accessories" && !isAlreadyExternalReal(p)),
    };
    const fsCursors = { electronics: 0, fashion: 0, accessories: 0 };

    for (const item of fakeItems) {
      let targetCat = "accessories";
      if (item.category === "electronics") targetCat = "electronics";
      else if (item.category === "men's clothing" || item.category === "women's clothing") targetCat = "fashion";
      else if (item.category === "jewelery") targetCat = "accessories";

      const list = fsTargets[targetCat];
      const idx = fsCursors[targetCat];
      if (!list || idx >= list.length) continue;

      const p = list[idx];
      const ok = applyImageAndMeta(p, {
        name: item.title,
        brand: item.title.split(" ")[0],
        description: item.description,
        image: item.image,
        sourceLabel: "FakeStore Verified",
        usedUrls,
        usedNames,
        usedSlugs,
      });
      if (ok) {
        fsCursors[targetCat]++;
        fsApplied++;
      }
    }
  } catch (err) {
    console.log("  FakeStore error:", err.message);
  }
  console.log(`   -> Applied ${fsApplied} real FakeStoreAPI products`);

  // =====================================================================
  // SOURCE 2: Makeup API (real beauty brands: Clinique, Maybelline, L'Oreal, NYX)
  // =====================================================================
  console.log("2. Fetching Makeup API (beauty products)...");
  let makeupApplied = 0;
  try {
    const beautySlots = products.filter((p) => p.category === "beauty" && !isAlreadyExternalReal(p));
    const brands = ["maybelline", "loreal", "clinique", "nyx", "revlon"];
    let slotIdx = 0;

    for (const brand of brands) {
      if (slotIdx >= beautySlots.length) break;
      const items = await fetchJson(`https://makeup-api.herokuapp.com/api/v1/products.json?brand=${brand}`);
      for (const item of items) {
        if (slotIdx >= beautySlots.length) break;
        const img = normalizeUrl(item.api_featured_image || item.image_link);
        if (!img || !img.startsWith("https://")) continue;
        // Skip tiny thumbnails
        if (img.includes("w158,h184")) continue;
        const name = decodeHtml(item.name);
        if (!name || name.length < 6 || name.length > 85) continue;

        const ok = applyImageAndMeta(beautySlots[slotIdx], {
          name,
          brand: item.brand ? item.brand.charAt(0).toUpperCase() + item.brand.slice(1) : brand,
          description: decodeHtml(item.description || `${name} crafted by ${brand} for effortless everyday beauty and lasting comfort.`),
          image: img,
          sourceLabel: "Makeup Catalog",
          usedUrls,
          usedNames,
          usedSlugs,
        });
        if (ok) {
          slotIdx++;
          makeupApplied++;
        }
      }
    }
  } catch (err) {
    console.log("  MakeupAPI error:", err.message);
  }
  console.log(`   -> Applied ${makeupApplied} real Makeup API products`);

  // =====================================================================
  // SOURCE 3: Open Beauty Facts (real skincare, haircare, lotions, soaps)
  // =====================================================================
  console.log("3. Fetching Open Beauty Facts...");
  let obfApplied = 0;
  try {
    const beautySlots = products.filter(
      (p) => p.category === "beauty" && !isAlreadyExternalReal(p) && p.images[0].includes("unsplash.com")
    );
    const terms = ["shampoo", "face cream", "sunscreen", "perfume"];
    let slotIdx = 0;

    for (const term of terms) {
      if (slotIdx >= beautySlots.length) break;
      const data = await fetchJson(
        `https://world.openbeautyfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(term)}&search_simple=1&action=process&json=1&page_size=20`
      );
      for (const item of data.products || []) {
        if (slotIdx >= beautySlots.length) break;
        const img = normalizeUrl(item.image_front_url);
        const name = decodeHtml(item.product_name);
        if (!img || !name || name.length < 5 || name.length > 70) continue;
        if (!/^[a-zA-Z0-9\s&'.,\-()]+$/.test(name)) continue;

        const brand = decodeHtml((item.brands || "").split(",")[0]) || beautySlots[slotIdx].brand;
        const ok = applyImageAndMeta(beautySlots[slotIdx], {
          name: `${brand} ${name}`.trim(),
          brand,
          description: `${name} by ${brand}. Authentic ${term} formula sourced with verified packaging and everyday gentle care.`,
          image: img,
          sourceLabel: "Open Beauty Facts",
          usedUrls,
          usedNames,
          usedSlugs,
        });
        if (ok) {
          slotIdx++;
          obfApplied++;
        }
      }
    }
  } catch (err) {
    console.log("  OpenBeautyFacts error:", err.message);
  }
  console.log(`   -> Applied ${obfApplied} real Open Beauty Facts products`);

  // =====================================================================
  // SOURCE 4: DummyJSON remaining items (furniture & womens-jewellery)
  // =====================================================================
  console.log("4. Applying remaining DummyJSON categories (home-kitchen, accessories)...");
  let djExtra = 0;
  try {
    const dj = await fetchJson("https://dummyjson.com/products?limit=200");
    const extraMaps = [
      { dCat: "furniture", tCat: "home-kitchen" },
      { dCat: "womens-jewellery", tCat: "accessories" },
    ];
    for (const m of extraMaps) {
      const candidates = (dj.products || []).filter((x) => x.category === m.dCat && !usedUrls.has(x.thumbnail));
      const slots = products.filter((p) => p.category === m.tCat && p.images[0].includes("unsplash.com"));
      let si = 0;
      for (const item of candidates) {
        if (si >= slots.length) break;
        const ok = applyImageAndMeta(slots[si], {
          name: item.title,
          brand: item.brand || slots[si].brand,
          description: item.description,
          image: item.thumbnail,
          sourceLabel: "DummyJSON Studio",
          usedUrls,
          usedNames,
          usedSlugs,
        });
        if (ok) {
          si++;
          djExtra++;
        }
      }
    }
  } catch (err) {
    console.log("  DummyJSON extra error:", err.message);
  }
  console.log(`   -> Applied ${djExtra} extra DummyJSON products`);

  // =====================================================================
  // SOURCE 5: Wikimedia Commons + gentle Openverse (Flickr/Wikimedia)
  // Replace plus.unsplash.com photos with diverse real web photography!
  // =====================================================================
  console.log("5. Fetching diverse real photography from Wikimedia Commons & Openverse...");
  const mediaQueries = {
    electronics: ["headphones sony", "soundbar speaker", "camera dslr"],
    mobiles: ["iphone smartphone", "android smartphone"],
    laptops: ["macbook laptop", "thinkpad laptop"],
    fashion: ["denim jacket", "cotton shirt"],
    shoes: ["sneakers running", "leather shoes"],
    "home-kitchen": ["coffee maker espresso", "kitchen blender"],
    sports: ["soccer ball", "dumbbells gym"],
    toys: ["lego bricks", "board game"],
    accessories: ["usb charger", "laptop backpack"],
  };

  let ovApplied = 0;
  for (const [cat, queries] of Object.entries(mediaQueries)) {
    const targetSlots = products.filter(
      (p) => p.category === cat && p.images[0].includes("plus.unsplash.com")
    );
    if (targetSlots.length === 0) continue;

    let photoPool = [];
    for (const q of queries) {
      const wm = await fetchWikimediaImages(q, 12);
      photoPool.push(...wm);
    }
    // Single polite Openverse call per category (no auth filter, small page_size)
    const ov = await fetchOpenverseImages(queries[0], 15);
    photoPool.push(...ov);
    await new Promise((r) => setTimeout(r, 400));

    // Dedupe pool and keep only unique URLs not already used
    const uniquePool = [];
    const seen = new Set();
    for (const item of photoPool) {
      if (seen.has(item.url) || usedUrls.has(item.url)) continue;
      seen.add(item.url);
      uniquePool.push(item);
    }

    let pi = 0;
    let replaced = 0;
    for (const slot of targetSlots) {
      if (pi >= uniquePool.length) break;
      const photo = uniquePool[pi++];
      const oldUrl = slot.images[0];
      usedUrls.delete(oldUrl);
      slot.thumbnail = photo.url;
      slot.images = [photo.url];
      if (Array.isArray(slot.productImages) && slot.productImages[0]) {
        slot.productImages[0].imageUrl = photo.url;
      }
      if (slot.variantImages && typeof slot.variantImages === "object") {
        const nv = {};
        for (const k of Object.keys(slot.variantImages)) nv[k] = [photo.url];
        slot.variantImages = nv;
      }
      if (Array.isArray(slot.variants)) {
        slot.variants = slot.variants.map((v) => ({ ...v, images: [photo.url] }));
      }
      usedUrls.add(photo.url);
      replaced++;
      ovApplied++;
    }
    console.log(`   -> ${cat}: replaced ${replaced}/${targetSlots.length} plus.unsplash.com photos (${uniquePool.length} unique found)`);
  }

  // Save updated catalog
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), "utf8");

  // Strict Final Audit
  const check = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  const urls = new Set(), names = new Set(), slugs = new Set();
  const hosts = {};
  let du = 0, dn = 0, ds = 0;
  for (const p of check) {
    const u = p.images[0];
    if (urls.has(u)) du++; else urls.add(u);
    if (names.has(p.name.toLowerCase())) dn++; else names.add(p.name.toLowerCase());
    if (slugs.has(p.slug)) ds++; else slugs.add(p.slug);
    try {
      const h = new URL(u).hostname;
      hosts[h] = (hosts[h] || 0) + 1;
    } catch {}
  }

  console.log("\n=== MULTI-SOURCE FINAL AUDIT ===");
  console.log("Total products:", check.length);
  console.log("Unique URLs:", urls.size, "| dupes:", du);
  console.log("Unique Names:", names.size, "| dupes:", dn);
  console.log("Unique Slugs:", slugs.size, "| dupes:", ds);
  console.log("Distinct Image Hostnames:", Object.keys(hosts).length);
  console.log("Image Host Breakdown:", hosts);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
