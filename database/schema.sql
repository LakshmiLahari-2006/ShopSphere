-- ShopSphere Relational Database Schema (PostgreSQL / SQLite Compatible Core)
-- Enforces unique product slugs and strictly unique product media assets.

CREATE TABLE IF NOT EXISTS categories (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    slug        TEXT NOT NULL UNIQUE,
    description TEXT,
    banner_url  TEXT
);

CREATE TABLE IF NOT EXISTS brands (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    slug        TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
    id              TEXT PRIMARY KEY,
    slug            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    brand           TEXT NOT NULL,
    category        TEXT NOT NULL,
    subcategory     TEXT NOT NULL,
    price_inr       INTEGER NOT NULL CHECK (price_inr >= 0),
    original_price  INTEGER NOT NULL CHECK (original_price >= 0),
    discount_pct    INTEGER NOT NULL DEFAULT 0,
    rating          REAL NOT NULL DEFAULT 0,
    reviews_count   INTEGER NOT NULL DEFAULT 0,
    stock           INTEGER NOT NULL DEFAULT 0,
    thumbnail       TEXT NOT NULL,
    short_desc      TEXT,
    description     TEXT,
    is_featured     INTEGER NOT NULL DEFAULT 0,
    is_best_seller  INTEGER NOT NULL DEFAULT 0,
    updated_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price_inr);
CREATE INDEX IF NOT EXISTS idx_products_rating ON products(rating);

-- Hard uniqueness constraint ensuring NO image URL or byte hash repeats across products
CREATE TABLE IF NOT EXISTS product_media (
    id          TEXT PRIMARY KEY,
    product_id  TEXT NOT NULL,
    image_url   TEXT NOT NULL UNIQUE,
    canonical   TEXT NOT NULL,
    sha256_key  TEXT NOT NULL UNIQUE,
    is_primary  INTEGER NOT NULL DEFAULT 0,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_media_product ON product_media(product_id);

CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user',
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id              TEXT PRIMARY KEY,
    order_number    TEXT NOT NULL UNIQUE,
    user_id         TEXT NOT NULL,
    subtotal_inr    INTEGER NOT NULL,
    delivery_fee    INTEGER NOT NULL DEFAULT 0,
    discount_inr    INTEGER NOT NULL DEFAULT 0,
    total_inr       INTEGER NOT NULL,
    payment_method  TEXT NOT NULL,
    payment_status  TEXT NOT NULL,
    order_status    TEXT NOT NULL,
    idempotency_key TEXT UNIQUE,
    created_at      TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
    id          TEXT PRIMARY KEY,
    order_id    TEXT NOT NULL,
    product_id  TEXT NOT NULL,
    product_name TEXT NOT NULL,
    unit_price  INTEGER NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
    id                  TEXT PRIMARY KEY,
    product_id          TEXT NOT NULL,
    user_id             TEXT NOT NULL,
    rating              INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title               TEXT NOT NULL,
    comment             TEXT NOT NULL,
    is_verified         INTEGER NOT NULL DEFAULT 0,
    helpful_votes       INTEGER NOT NULL DEFAULT 0,
    created_at          TEXT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
