import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectMongo } from "../database/mongo.js";
import { MongoProduct, MongoUser, MongoOrder, MongoReview } from "../database/mongoModels.js";

dotenv.config();

async function seedMongo() {
  if (!process.env.MONGODB_URI) {
    console.error("Set MONGODB_URI in your environment (e.g. MongoDB Atlas or mongodb://127.0.0.1:27017/shopsphere).");
    process.exit(1);
  }

  const ok = await connectMongo();
  if (!ok) {
    console.error("Could not connect to MongoDB.");
    process.exit(1);
  }

  const dataDir = fs.existsSync(path.resolve(process.cwd(), "data"))
    ? path.resolve(process.cwd(), "data")
    : path.resolve(process.cwd(), "server", "data");

  const products = JSON.parse(fs.readFileSync(path.join(dataDir, "products.json"), "utf-8"));
  const db = JSON.parse(fs.readFileSync(path.join(dataDir, "db.json"), "utf-8"));

  console.log(`[SeedMongo] Upserting ${products.length} products into MongoDB...`);
  await MongoProduct.bulkWrite(
    products.map((p: any) => ({
      updateOne: {
        filter: { id: p.id },
        update: { $set: p },
        upsert: true,
      },
    }))
  );

  if (Array.isArray(db.users) && db.users.length > 0) {
    await MongoUser.bulkWrite(
      db.users.map((u: any) => ({
        updateOne: { filter: { id: u.id }, update: { $set: u }, upsert: true },
      }))
    );
  }

  if (Array.isArray(db.orders) && db.orders.length > 0) {
    await MongoOrder.bulkWrite(
      db.orders.map((o: any) => ({
        updateOne: { filter: { id: o.id }, update: { $set: o }, upsert: true },
      }))
    );
  }

  if (Array.isArray(db.reviews) && db.reviews.length > 0) {
    await MongoReview.bulkWrite(
      db.reviews.map((r: any) => ({
        updateOne: { filter: { id: r.id }, update: { $set: r }, upsert: true },
      }))
    );
  }

  const prodCount = await MongoProduct.countDocuments();
  console.log(`[SeedMongo] Complete! MongoDB now holds ${prodCount} products.`);
  await mongoose.disconnect();
}

seedMongo().catch((err) => {
  console.error("[SeedMongo] Failed:", err);
  process.exit(1);
});
