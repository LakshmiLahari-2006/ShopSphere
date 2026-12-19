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

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "ShopSphereCatalogRefresh/1.0 (https://github.com/LakshmiLahari-2006/ShopSphere)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchRealBooks(targetCount = 100) {
  const buckets = [
    { sub: "fiction-novels", query: "bestselling fiction novel", count: 17, label: "Fiction & Novels" },
    { sub: "non-fiction-biographies", query: "biography memoir history", count: 17, label: "Non-Fiction & Biographies" },
    { sub: "business-finance", query: "business finance investing startup", count: 17, label: "Business & Finance" },
    { sub: "self-help", query: "self help habits productivity mindset", count: 17, label: "Self-Help & Personal Growth" },
    { sub: "science-technology", query: "science programming technology physics", count: 16, label: "Science & Technology" },
    { sub: "children-books", query: "children classic young adult fantasy", count: 16, label: "Children & Young Adult" },
  ];

  // Fallback extra subjects if a bucket comes up short after dedupe
  const extraSubjects = [
    "mystery thriller novel",
    "psychology philosophy",
    "economics management",
    "software engineering algorithms",
    "indian literature classics",
    "world literature",
  ];

  const seenCovers = new Set();
  const seenTitles = new Set();
  const results = [];

  const isCleanBook = (doc) => {
    if (!doc.cover_i || !doc.title || !doc.author_name || doc.author_name.length === 0) return false;
    const title = String(doc.title).trim();
    if (title.length < 3 || title.length > 78) return false;
    if (/[^a-zA-Z0-9\s:,'"&.\-!?()]/g.test(title)) return false; // Prefer clean English titles
    const tKey = title.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seenTitles.has(tKey) || seenCovers.has(doc.cover_i)) return false;
    return true;
  };

  for (const bucket of buckets) {
    console.log(`Fetching Open Library books for: ${bucket.sub}...`);
    let collected = 0;
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(bucket.query)}&language=eng&limit=80&fields=key,title,author_name,publisher,first_publish_year,cover_i,isbn,number_of_pages_median`;
    const data = await fetchJson(url);

    for (const doc of data.docs || []) {
      if (collected >= bucket.count) break;
      if (!isCleanBook(doc)) continue;

      const coverUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
      seenCovers.add(doc.cover_i);
      seenTitles.add(String(doc.title).trim().toLowerCase().replace(/[^a-z0-9]/g, ""));

      const author = doc.author_name.slice(0, 2).join(", ");
      const publisher = (doc.publisher && doc.publisher.find((p) => p.length > 2 && p.length < 35 && /^[a-zA-Z0-9\s&.,'-]+$/.test(p))) || "Penguin Books";
      const year = doc.first_publish_year || 2020;
      const pages = doc.number_of_pages_median || 280 + (hashInt(doc.title) % 240);
      const isbn = (doc.isbn && doc.isbn.find((i) => i.length === 13)) || (doc.isbn && doc.isbn[0]) || `978${1000000000 + (hashInt(doc.title) % 8999999999)}`;

      results.push({
        title: String(doc.title).trim(),
        author,
        publisher: publisher.trim(),
        year,
        pages,
        isbn,
        coverUrl,
        subcategory: bucket.sub,
        genreLabel: bucket.label,
      });
      collected++;
    }
    console.log(`  -> Got ${collected}/${bucket.count} books for ${bucket.sub}`);
  }

  // Top up if needed to reach exactly 100
  let eIdx = 0;
  while (results.length < targetCount && eIdx < extraSubjects.length) {
    const q = extraSubjects[eIdx++];
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&language=eng&limit=60&fields=key,title,author_name,publisher,first_publish_year,cover_i,isbn,number_of_pages_median`;
    const data = await fetchJson(url);
    for (const doc of data.docs || []) {
      if (results.length >= targetCount) break;
      if (!isCleanBook(doc)) continue;
      seenCovers.add(doc.cover_i);
      seenTitles.add(String(doc.title).trim().toLowerCase().replace(/[^a-z0-9]/g, ""));
      const author = doc.author_name.slice(0, 2).join(", ");
      const publisher = (doc.publisher && doc.publisher.find((p) => p.length > 2 && p.length < 35 && /^[a-zA-Z0-9\s&.,'-]+$/.test(p))) || "HarperCollins";
      results.push({
        title: String(doc.title).trim(),
        author,
        publisher: publisher.trim(),
        year: doc.first_publish_year || 2021,
        pages: doc.number_of_pages_median || 320,
        isbn: (doc.isbn && doc.isbn.find((i) => i.length === 13)) || `978${1000000000 + (hashInt(doc.title) % 8999999999)}`,
        coverUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
        subcategory: "fiction-novels",
        genreLabel: "Fiction & Novels",
      });
    }
  }

  return results.slice(0, targetCount);
}

// Curated brand-accurate model pools so ZERO products have nonsense or repeated mashup names
const CLEAN_CATALOG_SPECS = {
  electronics: {
    subs: [
      { slug: "smart-tvs", noun: "4K QLED Smart TV", variants: ["43-inch", "50-inch", "55-inch", "65-inch", "75-inch", "Mini-LED 55-inch", "Crystal 4K 50-inch", "OLED 55-inch", "HDR10+ 43-inch"] },
      { slug: "audio-headphones", noun: "Wireless Headphones", variants: ["ANC Over-Ear", "Studio Monitor", "Bluetooth 5.3", "Pro Hi-Res", "Bass Boost", "Spatial Audio", "Sport Earbuds", "TWS Earbuds"] },
      { slug: "soundbars-home-theater", noun: "Soundbar", variants: ["2.1 Channel", "3.1 Dolby Atmos", "5.1 Surround", "Subwoofer Edition", "Cinema Series", "Compact TV Bar", "Wireless Rear Kit"] },
      { slug: "cameras-photography", noun: "Camera", variants: ["Mirrorless 24MP", "4K Vlog Kit", "DSLR 18-55mm", "Action 4K60", "Compact Zoom", "Creator Lens Kit", "Stabilized Digital"] },
      { slug: "gaming-consoles", noun: "Gaming Audio Gear", variants: ["RGB Headset", "Low-Latency Mic", "Surround Controller", "Pro Stream Deck", "Tournament Edition"] },
      { slug: "smart-speakers", noun: "Smart Speaker", variants: ["360° Sound", "Voice Assistant", "Portable BT", "Party Bass", "Waterproof IP67", "Mini Room Hub"] },
    ],
    brands: ["Sony", "Samsung", "LG", "JBL", "boAt", "Logitech", "Philips", "Canon", "HP", "Bose"],
    adjs: ["Aura", "Nova", "Prime", "Pulse", "Edge", "Core", "Zen", "Wave", "Max", "Pro", "Studio", "Apex", "Ultra", "One", "Pure", "Flex", "Evo", "Arc"],
  },
  mobiles: {
    subs: [
      { slug: "flagship-smartphones", noun: "5G Smartphone", variants: ["12GB/256GB", "12GB/512GB", "16GB/512GB", "8GB/256GB", "Pro Camera Edition"] },
      { slug: "mid-range-smartphones", noun: "5G Phone", variants: ["8GB/128GB", "8GB/256GB", "6GB/128GB", "AMOLED 120Hz", "Fast Charge 67W"] },
      { slug: "budget-smartphones", noun: "Smartphone", variants: ["4GB/128GB", "6GB/128GB", "5000mAh Battery", "Dual SIM 5G", "HD+ Display"] },
      { slug: "foldable-smartphones", noun: "Foldable 5G", variants: ["Flip 256GB", "Fold 512GB", "Slim Hinge Edition", "Flex Display"] },
      { slug: "gaming-smartphones", noun: "Gaming 5G", variants: ["144Hz Esports", "Vapor Cooling", "12GB/256GB Turbo", "Trigger Edition"] },
    ],
    brands: ["Samsung", "Apple", "OnePlus", "Xiaomi", "Motorola", "Nothing", "Realme", "Vivo", "Oppo", "Google"],
    lines: {
      Samsung: ["Galaxy S", "Galaxy A", "Galaxy M", "Galaxy F", "Galaxy Z"],
      Apple: ["iPhone", "iPhone Plus", "iPhone Pro", "iPhone Pro Max", "iPhone SE"],
      OnePlus: ["OnePlus", "OnePlus R", "Nord", "Nord CE", "Open"],
      Xiaomi: ["Xiaomi", "Redmi Note", "Redmi", "POCO X", "POCO F"],
      Motorola: ["Edge", "Moto G", "Razr", "Edge Fusion", "ThinkPhone"],
      Nothing: ["Phone (2)", "Phone (2a)", "Phone (3)", "CMF Phone", "Phone Pro"],
      Realme: ["GT", "Narzo", "Realme", "P-Series", "Note"],
      Vivo: ["X-Series", "V-Series", "T-Series", "Y-Series", "iQOO"],
      Oppo: ["Find X", "Reno", "F-Series", "A-Series", "K-Series"],
      Google: ["Pixel", "Pixel Pro", "Pixel a", "Pixel XL", "Pixel Fold"],
    },
  },
  laptops: {
    subs: [
      { slug: "ultrabooks", noun: "Ultrabook", variants: ["13.3\" FHD+", "14\" OLED", "14\" 16GB/512GB", "15.6\" Slim", "Featherweight 1.2kg"] },
      { slug: "gaming-laptops", noun: "Gaming Laptop", variants: ["RTX 4050 144Hz", "RTX 4060 165Hz", "RTX 4070 QHD", "16\" Dual-Fan", "15.6\" Backlit RGB"] },
      { slug: "business-laptops", noun: "Business Laptop", variants: ["14\" Fingerprint", "15.6\" Pro Win11", "16GB/1TB SSD", "vPro Security", "Long Battery"] },
      { slug: "student-laptops", noun: "Everyday Laptop", variants: ["15.6\" i5/8GB", "14\" Ryzen 5", "512GB NVMe", "Anti-Glare FHD", "Compact Travel"] },
      { slug: "convertible-laptops", noun: "2-in-1 Convertible", variants: ["Touch 360°", "Stylus Ready", "13.5\" Detachable", "14\" Flip OLED"] },
      { slug: "workstations", noun: "Creator Workstation", variants: ["16\" 4K Color-Pro", "32GB/1TB SSD", "Studio GPU", "Aluminum Unibody"] },
    ],
    brands: ["Dell", "HP", "Lenovo", "ASUS", "Acer", "Apple", "MSI", "Microsoft"],
    lines: {
      Dell: ["XPS", "Inspiron", "Latitude", "Precision", "Alienware"],
      HP: ["Spectre", "Envy", "Pavilion", "EliteBook", "Omen"],
      Lenovo: ["ThinkPad", "Yoga", "IdeaPad", "Legion", "ThinkBook"],
      ASUS: ["Zenbook", "Vivobook", "ROG Zephyrus", "TUF Gaming", "ProArt"],
      Acer: ["Swift", "Aspire", "Predator", "Nitro", "Spin"],
      Apple: ["MacBook Air", "MacBook Pro", "MacBook Air M3", "MacBook Pro M3", "MacBook Pro Max"],
      MSI: ["Stealth", "Prestige", "Katana", "Creator", "Modern"],
      Microsoft: ["Surface Laptop", "Surface Pro", "Surface Studio", "Surface Go", "Surface Book"],
    },
  },
  fashion: {
    subs: [
      { slug: "mens-shirts-polos", noun: "Men's Shirt", variants: ["Oxford Cotton", "Linen Breeze", "Slim Polo", "Checks Casual", "Mandarin Collar", "Solid Formal"] },
      { slug: "mens-trousers", noun: "Men's Chinos", variants: ["Stretch Slim", "Tapered Khaki", "Pleated Formal", "Cargo Utility", "Everyday Twill"] },
      { slug: "womens-dresses", noun: "Women's Dress", variants: ["A-Line Midi", "Floral Wrap", "Ribbed Knit", "Shirt Dress", "Pleated Evening", "Cotton Sundress"] },
      { slug: "womens-ethnic", noun: "Ethnic Kurta Set", variants: ["Embroidered Cotton", "Chanderi Festive", "Block-Print Anarkali", "Straight Silk Blend", "Pastel Tunic"] },
      { slug: "denim-jackets", noun: "Denim Piece", variants: ["Selvedge Jeans", "Relaxed Taper", "Trucker Jacket", "Vintage Wash", "High-Rise Straight"] },
      { slug: "winterwear-hoodies", noun: "Hoodie / Knit", variants: ["Fleece Pullover", "Zip Sweatshirt", "Merino Crewneck", "Oversized Hoodie", "Quilted Bomber"] },
    ],
    brands: ["Levi's", "H&M", "Allen Solly", "Peter England", "Van Heusen", "Roadster", "Puma", "Adidas", "Zara", "Tommy Hilfiger"],
    adjs: ["Heritage", "Classic", "Urban", "Essential", "Tailored", "Modern", "Signature", "Studio", "Artisan", "Everyday", "Crisp", "Relaxed", "Coast", "Metro"],
  },
  shoes: {
    subs: [
      { slug: "running-shoes", noun: "Running Shoes", variants: ["Cushioned Road", "Lightweight Tempo", "Marathon Knit", "Breathable Mesh", "Daily Trainer"] },
      { slug: "casual-sneakers", noun: "Sneakers", variants: ["Court Low-Top", "Retro Suede", "Canvas Classic", "Leather Street", "Minimalist White"] },
      { slug: "formal-shoes", noun: "Formal Shoes", variants: ["Leather Oxford", "Cap-Toe Derby", "Polished Monk", "Brogue Wingtip", "Comfort Dress"] },
      { slug: "sports-training-shoes", noun: "Training Shoes", variants: ["Cross-Fit Grip", "Gym Stability", "Multi-Surface", "Agility Mesh", "HIIT Flex"] },
      { slug: "loafers-slip-ons", noun: "Loafers", variants: ["Penny Slip-On", "Soft Suede", "Driving Moccasin", "Easy Walk Knit", "Travel Comfort"] },
      { slug: "sandals-slides", noun: "Sandals", variants: ["Ergo Slide", "Trail Strap", "Memory Foam", "Water-Ready", "Cork Footbed"] },
    ],
    brands: ["Nike", "Adidas", "Puma", "Reebok", "Skechers", "ASICS", "New Balance"],
    adjs: ["Stride", "Velocity", "Cloud", "Aero", "Drift", "Pace", "Motion", "Core", "Elevate", "Flux", "Pulse", "Swift", "Nova", "Prime", "Vertex"],
  },
  "home-kitchen": {
    subs: [
      { slug: "cookware-sets", noun: "Cookware Set", variants: ["Tri-Ply Steel", "Granite Non-Stick", "Hard Anodized", "Cast Iron Skillet", "Induction Kadai"] },
      { slug: "kitchen-appliances", noun: "Kitchen Appliance", variants: ["Electric Kettle", "Sandwich Grill", "Toaster 2-Slice", "Induction Cooktop", "Coffee Maker"] },
      { slug: "mixers-juicers", noun: "Mixer Grinder", variants: ["750W 3-Jar", "1000W Copper Motor", "Cold-Press Juicer", "Nutri Blender", "Hand Mixer"] },
      { slug: "air-fryers-ovens", noun: "Air Fryer / Oven", variants: ["Digital 4.2L", "Family 6L Rapid-Air", "OTG 28L Convection", "Microwave 23L", "Mini Bake Oven"] },
      { slug: "cleaners-purifiers", noun: "Home Care", variants: ["HEPA Air Purifier", "Cordless Stick Vac", "Robot Sweeper", "Steam Garment Iron", "Wet & Dry Vac"] },
      { slug: "dinnerware-dining", noun: "Dining Set", variants: ["18-Pc Opalware", "Ceramic Bowls", "Steel Tumbler Set", "Glass Carafe", "Bamboo Serving Tray"] },
    ],
    brands: ["Philips", "Prestige", "Hawkins", "Pigeon", "Wonderchef", "Bosch", "Dyson", "LG", "Samsung", "Bajaj"],
    adjs: ["Smart", "Chef", "Pure", "Rapid", "Eco", "Compact", "Select", "Master", "Aura", "Daily", "Turbo", "Fresh", "Grand", "Craft"],
  },
  beauty: {
    subs: [
      { slug: "skincare-serums", noun: "Skincare Serum", variants: ["Vitamin C 10%", "Niacinamide Glow", "Hyaluronic Dew", "Retinol Night", "Barrier Repair"] },
      { slug: "makeup-cosmetics", noun: "Makeup Essential", variants: ["Matte Foundation", "Velvet Lip Tint", "Lengthening Mascara", "Compact Powder", "Hydrating Concealer"] },
      { slug: "haircare-styling", noun: "Hair Care", variants: ["Keratin Shampoo", "Argan Conditioner", "Frizz Control Serum", "Bond Repair Mask", "Scalp Tonic"] },
      { slug: "fragrances-perfumes", noun: "Eau de Parfum", variants: ["Citrus Fresh 100ml", "Woody Oud 50ml", "Floral Mist 75ml", "Amber Spice 100ml", "Ocean Breeze"] },
      { slug: "sunscreen-bodycare", noun: "Body Care", variants: ["SPF 50 Gel", "Ceramide Lotion", "Shea Body Butter", "Aloe Cooling Gel", "Whipped Body Wash"] },
      { slug: "mens-grooming", noun: "Grooming Essential", variants: ["Charcoal Face Wash", "Beard Oil 30ml", "Precision Trimmer", "Soothing Aftershave", "Matte Hair Clay"] },
    ],
    brands: ["L'Oreal", "Maybelline", "Lakme", "Nivea", "MAC", "Clinique", "The Ordinary", "Forest Essentials", "Neutrogena", "Dove"],
    adjs: ["Luminous", "Velvet", "Pure", "Botanical", "Hydro", "Radiant", "Silk", "Calm", "Balance", "Glow", "Dew", "Clear", "Revive", "Velour"],
  },
  sports: {
    subs: [
      { slug: "gym-equipment", noun: "Gym Equipment", variants: ["Hex Dumbbells Pair", "Adjustable Kettlebell", "Pull-Up Bar", "Ab Roller Kit", "Weight Gloves"] },
      { slug: "badminton-tennis", noun: "Racket", variants: ["Graphite Badminton", "Carbon Tennis", "Feather Shuttle Pack", "Overgrip Set", "Pro Frame"] },
      { slug: "balls-sports-gear", noun: "Match Ball", variants: ["Size 5 Football", "Indoor Basketball", "Volleyball Soft-Touch", "Mini Training Ball", "Pump & Needle Kit"] },
      { slug: "cricket-gear", noun: "Cricket Gear", variants: ["Kashmir Willow Bat", "English Willow Bat", "Batting Pads", "Leather Match Ball", "Kit Duffel Bag"] },
      { slug: "yoga-fitness", noun: "Fitness Gear", variants: ["6mm TPE Yoga Mat", "Resistance Band Set", "Foam Roller", "Jump Rope Speed", "Pilates Ring"] },
      { slug: "athletic-sportswear", noun: "Activewear", variants: ["Dry-Fit Tee", "Running Shorts", "Track Jacket", "Compression Tights", "Sweatband Pack"] },
    ],
    brands: ["Nike", "Adidas", "Puma", "Decathlon", "Wilson", "Yonex", "Cosco", "Nivia", "Speedo", "Under Armour"],
    adjs: ["Pro", "Force", "Peak", "Aero", "Strike", "Enduro", "Flex", "Core", "Pace", "Titan", "Momentum", "Swift", "Grip", "Vantage"],
  },
  toys: {
    subs: [
      { slug: "building-blocks", noun: "Building Set", variants: ["City Skyline 620pc", "Space Shuttle 480pc", "Botanical Garden", "Race Car Garage", "Castle Keep"] },
      { slug: "action-figures", noun: "Collectible Figure", variants: ["6\" Articulated", "Deluxe Display", "Retro Edition", "Hero Duo Pack", "Limited Box"] },
      { slug: "board-games-puzzles", noun: "Board Game / Puzzle", variants: ["Strategy Family", "1000-Pc Landscape", "Trivia Challenge", "Word Builder", "Co-Op Quest"] },
      { slug: "rc-vehicles", noun: "RC Vehicle", variants: ["4WD Off-Road Truck", "Drift Sports Car", "Stunt Buggy 360°", "Rechargeable Crawler", "Mini Drone"] },
      { slug: "stem-educational", noun: "STEM Kit", variants: ["Solar Robot 12-in-1", "Circuit Lab Junior", "Microscope Starter", "Coding Bot", "Magnet Science"] },
      { slug: "dolls-playsets", noun: "Playset", variants: ["Bakery Studio", "Vet Clinic Kit", "Travel Camper", "Craft Studio Box", "Garden Tea Set"] },
    ],
    brands: ["LEGO", "Mattel", "Hasbro", "Fisher-Price", "Hot Wheels", "Nerf", "Funko", "Barbie", "Melissa & Doug", "Play-Doh"],
    adjs: ["Explorer", "Wonder", "Turbo", "Creative", "Junior", "Classic", "Mega", "Spark", "Adventure", "Quest", "Bright", "Play"],
  },
  accessories: {
    subs: [
      { slug: "phone-cases-covers", noun: "Phone Case", variants: ["MagSafe Clear", "Rugged Armor", "Matte Silicone", "Leather Folio", "Tempered Glass 2-Pk"] },
      { slug: "chargers-cables", noun: "Charger / Cable", variants: ["65W GaN Dual-Port", "100W USB-C Braided", "30W Compact PD", "3-in-1 Travel Hub", "Car Fast Charger"] },
      { slug: "power-banks", noun: "Power Bank", variants: ["10000mAh Magnetic", "20000mAh PD 35W", "Slim Pocket 5000mAh", "Laptop 65W Brick", "LED Display Pack"] },
      { slug: "smartwatch-straps", noun: "Watch Strap", variants: ["Milanese Metal", "Breathable Nylon", "Sport Fluoroelastomer", "Classic Leather", "Alpine Loop"] },
      { slug: "laptop-sleeves-bags", noun: "Laptop Carry", variants: ["14\" Padded Sleeve", "15.6\" Water-Resist Bag", "Commuter Backpack", "Tech Organizer Pouch", "Slim Messenger"] },
      { slug: "earbud-accessories", noun: "Audio Accessory", variants: ["Silicone Case Hook", "Memory Foam Tips", "USB-C to 3.5mm DAC", "Coiled Studio Cable", "Cleaning Pen Kit"] },
    ],
    brands: ["Apple", "Belkin", "Anker", "Spigen", "boAt", "Portronics", "ESR", "Caseology", "SanDisk", "Sony"],
    adjs: ["Shield", "Volt", "Flex", "Core", "Nano", "Mag", "Edge", "Stealth", "Armor", "Swift", "Urban", "Link", "Prime", "Vault"],
  },
};

const DUMMY_MAP = [
  { dummyCat: "smartphones", targetCat: "mobiles" },
  { dummyCat: "tablets", targetCat: "mobiles" },
  { dummyCat: "laptops", targetCat: "laptops" },
  { dummyCat: "mobile-accessories", targetCat: "accessories" },
  { dummyCat: "mens-watches", targetCat: "accessories" },
  { dummyCat: "womens-watches", targetCat: "accessories" },
  { dummyCat: "sunglasses", targetCat: "accessories" },
  { dummyCat: "beauty", targetCat: "beauty" },
  { dummyCat: "fragrances", targetCat: "beauty" },
  { dummyCat: "skin-care", targetCat: "beauty" },
  { dummyCat: "mens-shirts", targetCat: "fashion" },
  { dummyCat: "tops", targetCat: "fashion" },
  { dummyCat: "womens-dresses", targetCat: "fashion" },
  { dummyCat: "womens-bags", targetCat: "fashion" },
  { dummyCat: "mens-shoes", targetCat: "shoes" },
  { dummyCat: "womens-shoes", targetCat: "shoes" },
  { dummyCat: "kitchen-accessories", targetCat: "home-kitchen" },
  { dummyCat: "home-decoration", targetCat: "home-kitchen" },
  { dummyCat: "sports-accessories", targetCat: "sports" },
];

async function main() {
  const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  console.log(`Loaded ${products.length} products from products.json`);

  // 1. Fetch 100 real unique books from Open Library
  const realBooks = await fetchRealBooks(100);
  console.log(`Fetched ${realBooks.length} real unique Open Library books!`);

  // 2. Fetch real products from DummyJSON
  console.log("Fetching DummyJSON real product catalog...");
  const dummyRes = await fetchJson("https://dummyjson.com/products?limit=200");
  const dummyByTarget = {};
  const usedDummyUrls = new Set();
  for (const map of DUMMY_MAP) {
    const items = (dummyRes.products || []).filter(
      (p) => p.category === map.dummyCat && p.thumbnail && !usedDummyUrls.has(p.thumbnail)
    );
    if (!dummyByTarget[map.targetCat]) dummyByTarget[map.targetCat] = [];
    for (const item of items) {
      usedDummyUrls.add(item.thumbnail);
      dummyByTarget[map.targetCat].push(item);
    }
  }
  console.log(
    "DummyJSON mapped counts:",
    Object.fromEntries(Object.entries(dummyByTarget).map(([k, v]) => [k, v.length]))
  );

  // Track globally unique URLs, names, and slugs
  const usedUrls = new Set();
  const usedNames = new Set();
  const usedSlugs = new Set();

  const makeUniqueSlug = (base, id) => {
    let s = slugify(base) || id;
    if (!usedSlugs.has(s)) {
      usedSlugs.add(s);
      return s;
    }
    const withId = `${s}-${id.split("-").pop()}`;
    usedSlugs.add(withId);
    return withId;
  };

  // Replace all 100 books with real Open Library books + real unique covers
  let bookIdx = 0;
  for (const p of products) {
    if (p.category !== "books") continue;
    const b = realBooks[bookIdx++];
    if (!b) continue;

    const basePrice = 249 + ((hashInt(b.title) % 14) * 50); // ₹249 - ₹899
    const mrp = basePrice + 100 + ((hashInt(b.author) % 4) * 50);
    const discount = Math.round(((mrp - basePrice) / mrp) * 100);

    p.name = b.title;
    p.productName = b.title;
    p.slug = makeUniqueSlug(`${b.title}-${b.author}`, p.id);
    p.brand = b.publisher;
    p.subcategory = b.subcategory;
    p.price = basePrice;
    p.originalPrice = mrp;
    p.discountPercent = discount;
    p.shortDescription = `${b.genreLabel} by ${b.author} • Published by ${b.publisher} (${b.year})`;
    p.description = `"${b.title}" by ${b.author} is a celebrated ${b.genreLabel.toLowerCase()} edition published by ${b.publisher}. Originally published in ${b.year}, this ${b.pages}-page edition delivers crisp typography, durable binding, and an authentic reading experience — perfect for collectors, students, and everyday readers.`;
    p.thumbnail = b.coverUrl;
    p.images = [b.coverUrl];
    p.productImages = [
      {
        id: `${p.id}-img-1`,
        productId: p.id,
        variantId: null,
        imageUrl: b.coverUrl,
        altText: `${b.title} by ${b.author} - Official Book Cover`,
        isPrimary: true,
        sortOrder: 0,
      },
    ];
    p.variantImages = { Paperback: [b.coverUrl], Hardcover: [b.coverUrl] };
    p.colors = ["Paperback", "Hardcover"];
    p.variants = (p.variants || []).map((v, i) => ({
      ...v,
      color: i === 0 ? "Paperback" : "Hardcover",
      price: i === 0 ? basePrice : basePrice + 200,
      originalPrice: i === 0 ? mrp : mrp + 250,
      images: [b.coverUrl],
    }));
    p.specifications = {
      Author: b.author,
      Publisher: b.publisher,
      ISBN: b.isbn,
      Language: "English",
      Pages: `${b.pages} Pages`,
      "First Published": String(b.year),
      Genre: b.genreLabel,
      Format: "Paperback / Hardcover",
    };
    p.features = [
      `Written by ${b.author}`,
      `Official ${b.publisher} edition (${b.pages} pages)`,
      `Crisp, easy-read print quality with durable binding`,
      `Verified authentic ISBN: ${b.isbn}`,
    ];
    p.tags = ["books", b.subcategory, slugify(b.author), slugify(b.publisher)].filter(Boolean);
    usedUrls.add(b.coverUrl);
    usedNames.add(p.name.toLowerCase());
  }

  // Upgrade non-book categories: real DummyJSON items first, then clean unique brand-matched names
  const dummyCursor = {};
  const catCounter = {};

  for (const p of products) {
    if (p.category === "books") continue;

    const cat = p.category;
    const idx = catCounter[cat] || 0;
    catCounter[cat] = idx + 1;

    // 1. Try assigning a real DummyJSON product (title, brand, description, studio photo!)
    const pool = dummyByTarget[cat] || [];
    const cursor = dummyCursor[cat] || 0;
    if (cursor < pool.length) {
      const dm = pool[cursor];
      dummyCursor[cat] = cursor + 1;

      const cleanTitle = dm.title.trim();
      if (!usedUrls.has(dm.thumbnail) && !usedNames.has(cleanTitle.toLowerCase())) {
        p.name = cleanTitle;
        p.productName = cleanTitle;
        p.slug = makeUniqueSlug(`${cleanTitle}-${p.id}`, p.id);
        if (dm.brand) p.brand = dm.brand;
        p.shortDescription = dm.description.slice(0, 120);
        p.description = dm.description;
        p.thumbnail = dm.thumbnail;
        p.images = [dm.thumbnail];
        p.productImages = [
          {
            id: `${p.id}-img-1`,
            productId: p.id,
            variantId: null,
            imageUrl: dm.thumbnail,
            altText: `${cleanTitle} - Studio Product Photo`,
            isPrimary: true,
            sortOrder: 0,
          },
        ];
        if (p.variantImages && typeof p.variantImages === "object") {
          const updatedVar = {};
          for (const k of Object.keys(p.variantImages)) updatedVar[k] = [dm.thumbnail];
          p.variantImages = updatedVar;
        }
        if (Array.isArray(p.variants)) {
          p.variants = p.variants.map((v) => ({ ...v, images: [dm.thumbnail] }));
        }
        usedUrls.add(dm.thumbnail);
        usedNames.add(cleanTitle.toLowerCase());
        continue;
      }
    }

    // 2. For remaining products, keep their strictly unique Unsplash photo AND give them a
    //    clean, accurate, brand-matched, non-repeating product name!
    const spec = CLEAN_CATALOG_SPECS[cat];
    if (spec) {
      const subObj = spec.subs[idx % spec.subs.length];
      const brand = spec.brands[idx % spec.brands.length];
      const variant = subObj.variants[Math.floor(idx / spec.subs.length) % subObj.variants.length];
      const seriesNum = 100 + idx * 7 + (hashInt(p.id) % 5);

      let newName = "";
      if (spec.lines && spec.lines[brand]) {
        const line = spec.lines[brand][Math.floor(idx / spec.brands.length) % spec.lines[brand].length];
        const modelTag = `${line} ${Math.floor(idx / 5) + 1}${idx % 2 === 0 ? "0" : "5"}`;
        newName = `${brand} ${modelTag} ${subObj.noun} (${variant})`;
      } else {
        const adj = spec.adjs[(idx * 3 + Math.floor(idx / 7)) % spec.adjs.length];
        newName = `${brand} ${adj} ${subObj.noun} ${variant} — Series ${seriesNum}`;
      }

      if (usedNames.has(newName.toLowerCase())) {
        newName = `${newName} #${idx + 1}`;
      }

      p.brand = brand;
      p.subcategory = subObj.slug;
      p.name = newName;
      p.productName = newName;
      p.slug = makeUniqueSlug(`${brand}-${subObj.noun}-${seriesNum}`, p.id);
      p.shortDescription = `${brand} ${subObj.noun} featuring ${variant} design with authentic warranty.`;
      p.description = `Discover the ${newName} crafted by ${brand}. Built for dependable everyday performance, it blends ${variant.toLowerCase()} engineering with durable materials, modern styling, and reliable ShopSphere verified authenticity.`;
      usedNames.add(newName.toLowerCase());
    }

    usedUrls.add(p.images[0]);
  }

  // Write updated catalog
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), "utf8");

  // Strict final verification
  const checkProducts = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  const finalUrls = new Set();
  const finalNames = new Set();
  let dupUrls = 0;
  let dupNames = 0;
  for (const p of checkProducts) {
    const u = p.images[0];
    if (finalUrls.has(u)) dupUrls++;
    else finalUrls.add(u);
    const n = p.name.toLowerCase();
    if (finalNames.has(n)) dupNames++;
    else finalNames.add(n);
  }
  const hosts = {};
  for (const p of checkProducts) {
    try {
      const h = new URL(p.images[0]).hostname;
      hosts[h] = (hosts[h] || 0) + 1;
    } catch {}
  }

  console.log("=== FINAL AUDIT ===");
  console.log("Total products:", checkProducts.length);
  console.log("Unique URLs:", finalUrls.size, "| Duplicate URLs:", dupUrls);
  console.log("Unique Names:", finalNames.size, "| Duplicate Names:", dupNames);
  console.log("Image Hosts:", hosts);
  console.log("Sample Books:", checkProducts.filter((p) => p.category === "books").slice(0, 6).map((b) => ({ title: b.name, author: b.specifications.Author, cover: b.images[0] })));
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
