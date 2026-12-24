import mongoose from "mongoose";

let isConnected = false;

export interface MongoStatus {
  engine: "mongodb" | "json-in-memory";
  configured: boolean;
  connected: boolean;
  dbName?: string;
}

/**
 * Connects to MongoDB Atlas / local MongoDB if MONGODB_URI is set.
 * Safely falls back to the in-memory/JSON DataStore when MONGODB_URI is absent,
 * keeping local development and Vercel preview builds working with zero downtime.
 */
export async function connectMongo(): Promise<boolean> {
  const uri = (process.env.MONGODB_URI || "").trim();
  if (!uri) {
    return false;
  }

  if (isConnected && mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    await mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB_NAME || "shopsphere",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`[MongoDB] Connected to database: ${mongoose.connection.name}`);
    return true;
  } catch (err: any) {
    console.warn(`[MongoDB] Connection unavailable (${err.message}). Using JSON/in-memory fallback.`);
    isConnected = false;
    return false;
  }
}

export function getMongoStatus(): MongoStatus {
  const configured = Boolean((process.env.MONGODB_URI || "").trim());
  const connected = isConnected && mongoose.connection.readyState === 1;
  return {
    engine: connected ? "mongodb" : "json-in-memory",
    configured,
    connected,
    ...(connected ? { dbName: mongoose.connection.name } : {}),
  };
}
