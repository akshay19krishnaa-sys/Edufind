const mongoose = require("mongoose");
const { initializeAdminSystem } = require("../utils/adminSetup");

// Global cache for serverless connection reuse across warm invocations
let cached = global._edufindMongoose;
if (!cached) {
  cached = global._edufindMongoose = {
    conn: null,
    promise: null,
    adminInitialized: false,
  };
}

/**
 * Connects to MongoDB Atlas with connection pooling/caching for Vercel Serverless
 * and ensures baseline admin/settings initialization runs once per cold start.
 */
async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI environment variable is missing.");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGO_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then(async (mongooseInstance) => {
        if (!cached.adminInitialized) {
          await initializeAdminSystem();
          cached.adminInitialized = true;
        }
        return mongooseInstance;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;
