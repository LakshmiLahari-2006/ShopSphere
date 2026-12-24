"""
ShopSphere Python Analytics, Search & Recommendation Microservice.
Uses only Python standard library (zero pip installs required).
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import sqlite3
from collections import Counter, defaultdict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parents[2]
PRODUCTS_JSON = ROOT / "server" / "data" / "products.json"
SCHEMA_SQL = ROOT / "database" / "schema.sql"
DB_PATH = Path(__file__).resolve().parent / "shopsphere.db"


def canonical_url(url: str) -> str:
    parsed = urlparse(url.strip())
    if parsed.scheme and parsed.netloc:
        return f"{parsed.scheme}://{parsed.netloc}{parsed.path}"
    return url.strip()


def tokenize(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9]+", (text or "").lower()) if len(t) > 2]


def sync_sqlite_from_catalog() -> dict:
    """Loads products.json into SQLite using database/schema.sql with strict uniqueness checks."""
    products = json.loads(PRODUCTS_JSON.read_text(encoding="utf-8"))
    schema = SCHEMA_SQL.read_text(encoding="utf-8")

    conn = sqlite3.connect(DB_PATH)
    conn.executescript(schema)
    conn.execute("DELETE FROM product_media")
    conn.execute("DELETE FROM products")

    inserted_products = 0
    inserted_media = 0
    skipped_dupes = 0
    seen_urls: set[str] = set()

    for p in products:
        pid = p.get("id")
        if not pid:
            continue
        conn.execute(
            """
            INSERT OR REPLACE INTO products
            (id, slug, name, brand, category, subcategory, price_inr, original_price,
             discount_pct, rating, reviews_count, stock, thumbnail, short_desc,
             description, is_featured, is_best_seller, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pid,
                p.get("slug", pid),
                p.get("name", ""),
                p.get("brand", ""),
                p.get("category", ""),
                p.get("subcategory", ""),
                int(p.get("price", 0)),
                int(p.get("originalPrice", p.get("price", 0))),
                int(p.get("discountPercent", 0)),
                float(p.get("rating", 0.0)),
                int(p.get("reviewsCount", 0)),
                int(p.get("stock", 0)),
                p.get("thumbnail") or (p.get("images") or [""])[0],
                p.get("shortDescription", ""),
                p.get("description", ""),
                1 if p.get("isFeatured") else 0,
                1 if p.get("isBestSeller") else 0,
                p.get("updatedAt", p.get("createdAt", "")),
            ),
        )
        inserted_products += 1

        for idx, img in enumerate(p.get("images") or []):
            if not img:
                continue
            canon = canonical_url(img)
            if img in seen_urls or canon in seen_urls:
                skipped_dupes += 1
                continue
            seen_urls.add(img)
            seen_urls.add(canon)
            sha_key = hashlib.sha256(canon.encode("utf-8")).hexdigest()
            conn.execute(
                """
                INSERT OR IGNORE INTO product_media
                (id, product_id, image_url, canonical, sha256_key, is_primary, sort_order)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (f"{pid}-m{idx}", pid, img, canon, sha_key, 1 if idx == 0 else 0, idx),
            )
            inserted_media += 1

    conn.commit()
    conn.close()
    return {
        "products_synced": inserted_products,
        "unique_media_synced": inserted_media,
        "duplicate_media_skipped": skipped_dupes,
        "db_path": str(DB_PATH),
    }


def compute_analytics(conn: sqlite3.Connection) -> dict:
    cur = conn.cursor()
    total_products = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    total_media = cur.execute("SELECT COUNT(*) FROM product_media").fetchone()[0]
    avg_price, avg_rating, avg_discount = cur.execute(
        "SELECT ROUND(AVG(price_inr), 2), ROUND(AVG(rating), 2), ROUND(AVG(discount_pct), 2) FROM products"
    ).fetchone()

    categories = [
        {
            "category": row[0],
            "count": row[1],
            "avg_price_inr": round(row[2] or 0, 2),
            "avg_rating": round(row[3] or 0, 2),
        }
        for row in cur.execute(
            """
            SELECT category, COUNT(*), AVG(price_inr), AVG(rating)
            FROM products
            GROUP BY category
            ORDER BY COUNT(*) DESC, category ASC
            """
        ).fetchall()
    ]

    top_brands = [
        {"brand": row[0], "products": row[1]}
        for row in cur.execute(
            """
            SELECT brand, COUNT(*) AS cnt
            FROM products
            GROUP BY brand
            ORDER BY cnt DESC, brand ASC
            LIMIT 12
            """
        ).fetchall()
    ]

    hosts: Counter[str] = Counter()
    for (url,) in cur.execute("SELECT image_url FROM product_media").fetchall():
        parsed = urlparse(url)
        hosts[parsed.netloc or "local-public"] += 1

    return {
        "engine": "Python 3 + SQLite",
        "total_products": total_products,
        "total_categories": len(categories),
        "unique_media_rows": total_media,
        "avg_price_inr": avg_price or 0,
        "avg_rating": avg_rating or 0,
        "avg_discount_pct": avg_discount or 0,
        "categories": categories,
        "top_brands": top_brands,
        "image_hosts": dict(hosts.most_common()),
    }


def compute_recommendations(conn: sqlite3.Connection, product_id: str, limit: int = 6) -> list[dict]:
    """Cosine-like token overlap + category/brand/rating affinity recommender."""
    rows = conn.execute(
        "SELECT id, slug, name, brand, category, subcategory, price_inr, rating, thumbnail FROM products"
    ).fetchall()
    target = next((r for r in rows if r[0] == product_id or r[1] == product_id), None)
    if not target:
        return []

    t_tokens = set(tokenize(f"{target[2]} {target[3]} {target[4]} {target[5]}"))
    t_cat, t_sub, t_brand, t_price = target[4], target[5], target[3], target[6] or 1

    scored: list[tuple[float, tuple]] = []
    for r in rows:
        if r[0] == target[0]:
            continue
        r_tokens = set(tokenize(f"{r[2]} {r[3]} {r[4]} {r[5]}"))
        overlap = len(t_tokens & r_tokens) / math.sqrt(max(1, len(t_tokens) * len(r_tokens)))
        cat_bonus = 0.45 if r[4] == t_cat else 0.0
        sub_bonus = 0.35 if r[5] == t_sub else 0.0
        brand_bonus = 0.15 if r[3] == t_brand else 0.0
        price_ratio = min(r[6], t_price) / max(1, max(r[6], t_price))
        rating_score = (r[7] or 0) / 5.0 * 0.2
        score = overlap + cat_bonus + sub_bonus + brand_bonus + (price_ratio * 0.15) + rating_score
        scored.append((score, r))

    scored.sort(key=lambda item: item[0], reverse=True)
    return [
        {
            "id": r[0],
            "slug": r[1],
            "name": r[2],
            "brand": r[3],
            "category": r[4],
            "price": r[6],
            "rating": r[7],
            "thumbnail": r[8],
            "similarity_score": round(score, 4),
        }
        for score, r in scored[:limit]
    ]


def search_sqlite(conn: sqlite3.Connection, q: str, category: str, max_price: int | None, sort: str, limit: int) -> list[dict]:
    sql = "SELECT id, slug, name, brand, category, price_inr, rating, thumbnail FROM products WHERE 1=1"
    params: list = []
    if q:
        sql += " AND (LOWER(name) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)"
        like = f"%{q.lower()}%"
        params.extend([like, like, like, like])
    if category:
        sql += " AND LOWER(category) = ?"
        params.append(category.lower())
    if max_price is not None:
        sql += " AND price_inr <= ?"
        params.append(max_price)

    order_map = {
        "price-asc": "price_inr ASC",
        "price-desc": "price_inr DESC",
        "rating": "rating DESC",
    }
    sql += f" ORDER BY {order_map.get(sort, 'is_featured DESC, rating DESC')} LIMIT ?"
    params.append(max(1, min(limit, 100)))

    return [
        {
            "id": r[0],
            "slug": r[1],
            "name": r[2],
            "brand": r[3],
            "category": r[4],
            "price": r[5],
            "rating": r[6],
            "thumbnail": r[7],
        }
        for r in conn.execute(sql, params).fetchall()
    ]


def run_audit(conn: sqlite3.Connection) -> dict:
    cur = conn.cursor()
    total_products = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    total_media = cur.execute("SELECT COUNT(*) FROM product_media").fetchone()[0]
    unique_sha = cur.execute("SELECT COUNT(DISTINCT sha256_key) FROM product_media").fetchone()[0]
    unique_slugs = cur.execute("SELECT COUNT(DISTINCT slug) FROM products").fetchone()[0]
    return {
        "engine": "Python 3 SHA-256 + SQLite Audit",
        "total_products": total_products,
        "total_media": total_media,
        "unique_sha256": unique_sha,
        "unique_slugs": unique_slugs,
        "duplicate_media_count": total_media - unique_sha,
        "duplicate_slug_count": total_products - unique_slugs,
        "passed": (total_media == unique_sha) and (total_products == unique_slugs),
    }


class ShopSpherePythonHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)

        conn = sqlite3.connect(DB_PATH)
        try:
            if parsed.path == "/health":
                count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
                return self._send_json(200, {"status": "ok", "service": "ShopSphere Python Analytics API", "products": count})
            if parsed.path == "/api/py/analytics":
                return self._send_json(200, compute_analytics(conn))
            if parsed.path == "/api/py/audit":
                return self._send_json(200, run_audit(conn))
            if parsed.path == "/api/py/recommendations":
                pid = (params.get("product_id") or [""])[0]
                limit = int((params.get("limit") or ["6"])[0])
                recs = compute_recommendations(conn, pid, max(1, min(limit, 24)))
                return self._send_json(200, {"product_id": pid, "recommendations": recs})
            if parsed.path == "/api/py/search":
                q = (params.get("q") or [""])[0].strip()
                cat = (params.get("category") or [""])[0].strip()
                mp_raw = (params.get("max_price") or [""])[0].strip()
                max_price = int(mp_raw) if mp_raw.isdigit() else None
                sort = (params.get("sort") or ["featured"])[0]
                limit = int((params.get("limit") or ["20"])[0])
                return self._send_json(200, {"results": search_sqlite(conn, q, cat, max_price, sort, limit)})
            return self._send_json(404, {"error": "Endpoint not found"})
        finally:
            conn.close()

    def log_message(self, format: str, *args):
        print(f"[PythonAPI] {format % args}")


if __name__ == "__main__":
    import sys

    if "--sync" in sys.argv:
        summary = sync_sqlite_from_catalog()
        print(json.dumps(summary, indent=2))
        sys.exit(0)

    if not DB_PATH.exists():
        summary = sync_sqlite_from_catalog()
        print("[PythonAPI] Initialized SQLite database:", json.dumps(summary))

    port = 8000
    server = ThreadingHTTPServer(("127.0.0.1", port), ShopSpherePythonHandler)
    print(f"ShopSphere Python Analytics API running on http://127.0.0.1:{port}")
    server.serve_forever()
