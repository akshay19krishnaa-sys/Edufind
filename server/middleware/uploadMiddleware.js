const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");
const { isCloudinaryConfigured } = require("../config/cloudinary");

// Base upload directory (used only for local disk fallback in development)
const UPLOAD_ROOT = path.join(__dirname, "..", "uploads");
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

// Supported image formats
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

/**
 * Configure disk storage for a given subfolder (lazy dir creation on upload only)
 */
function createDiskStorage(subfolder) {
  const targetDir = path.join(UPLOAD_ROOT, subfolder);

  return multer.diskStorage({
    destination: (req, file, cb) => {
      try {
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        cb(null, targetDir);
      } catch (err) {
        cb(err);
      }
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
      const prefix = subfolder.replace(/[^a-zA-Z0-9]/g, "");
      cb(null, `${prefix}-${uniqueSuffix}${ext}`);
    },
  });
}

/**
 * File filter to strictly validate MIME type and extension
 */
function imageFileFilter(req, file, cb) {
  const mime = file.mimetype.toLowerCase();
  const ext = path.extname(file.originalname).toLowerCase();

  const isMimeValid = ALLOWED_MIME_TYPES.includes(mime);
  const isExtValid = ALLOWED_EXTENSIONS.includes(ext);

  if (isMimeValid && isExtValid) {
    return cb(null, true);
  }

  const err = new Error(
    "Invalid file format. Only JPEG, PNG, and WebP images are allowed."
  );
  err.code = "INVALID_FILE_TYPE";
  return cb(err, false);
}

/**
 * Factory to create a multer upload handler with standard limits and filters.
 * Uses memoryStorage on Vercel Serverless or when Cloudinary is active to avoid read-only FS errors.
 */
function createUploader(subfolder) {
  const storage =
    IS_SERVERLESS || isCloudinaryConfigured()
      ? multer.memoryStorage()
      : createDiskStorage(subfolder);

  return multer({
    storage,
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 1,
    },
    fileFilter: imageFileFilter,
  });
}

// Uploaders for institutes and courses
const instituteUploader = createUploader("institutes");
const courseUploader = createUploader("courses");

/**
 * Express middleware wrapper to catch Multer errors (file too large, invalid format, etc.)
 * and respond with friendly JSON messages
 */
function handleUpload(uploaderInstance, fieldName = "image") {
  const single = uploaderInstance.single(fieldName);

  return (req, res, next) => {
    single(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            message: "File too large. Maximum allowed file size is 5 MB.",
          });
        }
        return res.status(400).json({
          message: `Upload error: ${err.message}`,
        });
      }

      if (err) {
        return res.status(400).json({
          message: err.message || "File upload failed.",
        });
      }

      next();
    });
  };
}

module.exports = {
  UPLOAD_ROOT,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE,
  instituteUpload: handleUpload(instituteUploader, "image"),
  courseUpload: handleUpload(courseUploader, "image"),
};

