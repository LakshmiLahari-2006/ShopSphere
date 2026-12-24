import fs from "fs";
import path from "path";

const PRODUCTS_FILE = path.resolve(process.cwd(), "server/data/products.json");

const BLOCKED_IMAGE_IDS = [
  "1474552226712-ac0f0961a954",
  "1513279922550-250c2129b13a",
  "1521033719794-41049d18b8d4",
  "1591969851586-adbbd4accf81",
  "1700353612860-bd8ab8d71f05",
  "1683121105193-837e90f41085",
  "1539998045166-682834a24072",
  "1661370340223-75244c00ef7e",
  "1568663521381-33b7c467fda0",
  "1610241519159-8a62634bac9a",
  "1583900985737-6d0495555783",
  "1568441556126-f36ae0900180",
  "1526404746352-668ded9b50ab",
  "1683134407316-0246a46f33bc",
  "1607800371996-37476086c7e4",
  "1706403615881-d83dc2067c5d",
];

function canonicalUrl(u) {
  try {
    const parsed = new URL(u);
    return parsed.origin + parsed.pathname;
  } catch {
    return String(u || "").trim();
  }
}

const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
const urlOwners = new Map();
const canonOwners = new Map();
const names = new Set();
const slugs = new Set();
const hosts = {};

let crossDupes = 0;
let canonDupes = 0;
let nameDupes = 0;
let slugDupes = 0;
let blockedHits = 0;
let entityHits = 0;
let missingImages = 0;

for (const p of products) {
  const imgs = Array.isArray(p.images) ? p.images : [];
  if (imgs.length === 0 || !imgs[0]) {
    missingImages++;
    continue;
  }

  for (const img of imgs) {
    if (BLOCKED_IMAGE_IDS.some((id) => img.includes(id))) blockedHits++;
    if (urlOwners.has(img) && urlOwners.get(img) !== p.id) crossDupes++;
    else urlOwners.set(img, p.id);

    const c = canonicalUrl(img);
    if (canonOwners.has(c) && canonOwners.get(c) !== p.id) canonDupes++;
    else canonOwners.set(c, p.id);
  }

  if (p.variantImages) {
    for (const arr of Object.values(p.variantImages)) {
      for (const img of arr || []) {
        if (urlOwners.has(img) && urlOwners.get(img) !== p.id) crossDupes++;
      }
    }
  }

  const n = (p.name || "").toLowerCase().trim();
  if (names.has(n)) nameDupes++;
  else names.add(n);

  if (slugs.has(p.slug)) slugDupes++;
  else slugs.add(p.slug);

  if (/&[a-z]+;|&#\d+;/i.test(p.name || "")) entityHits++;

  try {
    const h = new URL(imgs[0]).hostname;
    hosts[h] = (hosts[h] || 0) + 1;
  } catch {}
}

console.log("=== ShopSphere Media & Catalog Uniqueness Audit ===");
console.log(`Total products       : ${products.length}`);
console.log(`Missing images       : ${missingImages}`);
console.log(`Exact URL duplicates : ${crossDupes}`);
console.log(`Canonical dupes      : ${canonDupes}`);
console.log(`Name duplicates      : ${nameDupes}`);
console.log(`Slug duplicates      : ${slugDupes}`);
console.log(`Blocked image IDs    : ${blockedHits}`);
console.log(`HTML entity names    : ${entityHits}`);
console.log(`Distinct image hosts : ${Object.keys(hosts).length}`);
console.log("Host breakdown       :", hosts);

const failed = missingImages > 0 || crossDupes > 0 || canonDupes > 0 || nameDupes > 0 || slugDupes > 0 || blockedHits > 0;
if (failed) {
  console.error("\nAUDIT FAILED — resolve duplicates or blocked assets before deploying.");
  process.exit(1);
}
console.log("\nAUDIT PASSED — 100% unique catalog imagery, names, and slugs verified.");
