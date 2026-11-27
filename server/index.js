
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const instituteRoutes = require("./routes/instituteRoutes");
const studentAuthRoutes = require("./routes/studentAuthRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const courseRoutes = require("./routes/courseRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const adminRoutes = require("./routes/adminRoutes");
const reportRoutes = require("./routes/reportRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();

// Configurable CORS support (normalizes trailing slashes for production/Vercel domains)
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",").map((s) => s.trim().replace(/\/$/, ""))
  : ["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, mobile apps, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      // Allow all origins in non-production environments
      if (!process.env.NODE_ENV || process.env.NODE_ENV === "development") {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");
      if (allowedOrigins.includes("*") || allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      // Allow Vercel preview deployments when a Vercel domain is configured
      const hasVercelOrigin = allowedOrigins.some((o) => o.endsWith(".vercel.app"));
      if (hasVercelOrigin && normalizedOrigin.endsWith(".vercel.app")) {
        return callback(null, true);
      }

      return callback(new Error(`CORS policy: Origin ${origin} is not allowed`));
    },
    credentials: true,
  })
);

app.use(express.json());

// Ensure MongoDB connection is established for every serverless invocation
app.use("/api", async (req, res, next) => {
  if (req.path === "/health") {
    return next();
  }
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
});

// Serve uploaded assets statically (local development fallback)
if (!process.env.VERCEL) {
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));
}

app.use("/api/institutes", instituteRoutes);
app.use("/api/auth", studentAuthRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/payments", paymentRoutes);

// Health check endpoint
app.get("/api/health", async (req, res) => {
  try {
    await connectDB();
  } catch {
    // Report disconnected state cleanly below
  }
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "EduFind API is running",
  });
});

// 404 handler for unmatched API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    message: `API endpoint ${req.originalUrl} not found`,
  });
});

// Centralized error handling middleware
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  const statusCode = err.status || err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || "Internal server error",
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
});

const PORT = process.env.PORT || 5000;

// Start local HTTP server only when executed directly (never in Vercel Serverless)
if (require.main === module && !process.env.VERCEL) {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing in .env file");
    process.exit(1);
  }

  connectDB()
    .then(() => {
      console.log("MongoDB connected successfully");
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
      });
    })
    .catch((error) => {
      console.error("MongoDB connection failed:", error.message);
      process.exit(1);
    });
}

module.exports = app;

