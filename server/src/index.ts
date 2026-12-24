import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import reviewRoutes from "./routes/reviews.js";
import couponRoutes from "./routes/coupons.js";
import adminRoutes from "./routes/admin.js";
import paymentRoutes from "./routes/payments.js";
import { DataStore } from "./services/store.js";
import { connectMongo, getMongoStatus } from "./database/mongo.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize data store & optional MongoDB connection
const store = DataStore.getInstance();
void connectMongo();

// Middlewares
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(morgan("dev"));

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "ShopSphere API",
    version: "1.0.0",
    time: new Date().toISOString(),
    totalProducts: store.getProducts({}).total,
    database: getMongoStatus(),
  });
});

// Security Response Headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Lightweight in-memory rate limiter for sensitive routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
    const key = `${req.baseUrl}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      const retrySec = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retrySec));
      return res.status(429).json({ error: `Too many requests. Please retry in ${retrySec}s.` });
    }
    bucket.count += 1;
    return next();
  };
}

// API Routes
app.use("/api/v1/auth", createRateLimiter(30, 60_000), authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/orders", createRateLimiter(20, 60_000), orderRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/coupons", couponRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/payments", paymentRoutes);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Unhandled Server Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 ShopSphere Server running at http://localhost:${PORT}`);
    console.log(`📦 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`🛍️ Products Catalog: ${store.getProducts({}).total} items seeded`);
    console.log(`===============================================`);
  });
}

export default app;
