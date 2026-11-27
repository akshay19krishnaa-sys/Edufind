const path = require("path");
const fs = require("fs");
const {
  uploadToCloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured,
} = require("../config/cloudinary");

const UPLOAD_ROOT = path.resolve(__dirname, "..", "uploads");

/**
 * Safely removes a file from disk or Cloudinary
 * @param {string} fileUrlOrPath - Path or URL
 * @param {string} [publicId] - Optional Cloudinary public ID
 */
async function safeDeleteFile(fileUrlOrPath, publicId = null) {
  // If a public ID is known and Cloudinary is configured, delete from Cloudinary
  if (publicId && isCloudinaryConfigured()) {
    try {
      await deleteFromCloudinary(publicId);
    } catch (e) {
      console.warn("Failed to delete Cloudinary asset by public ID:", e.message);
    }
  }

  if (!fileUrlOrPath || typeof fileUrlOrPath !== "string") return;

  // If URL is from Cloudinary and publicId wasn't passed directly, derive and delete
  if (fileUrlOrPath.includes("res.cloudinary.com")) {
    if (!publicId && isCloudinaryConfigured()) {
      try {
        const parts = fileUrlOrPath.split("/upload/");
        if (parts.length > 1) {
          const afterUpload = parts[1].replace(/^v\d+\//, "");
          const derivedPublicId = afterUpload.replace(/\.[^/.]+$/, "");
          await deleteFromCloudinary(derivedPublicId);
        }
      } catch (e) {
        console.warn("Failed to delete Cloudinary asset from URL:", e.message);
      }
    }
    return;
  }

  // Other remote URLs (http/https): do nothing
  if (fileUrlOrPath.startsWith("http://") || fileUrlOrPath.startsWith("https://")) {
    return;
  }

  // Local storage deletion
  const cleanPath = fileUrlOrPath.replace(/^\/?uploads\//, "");
  const fullPath = path.resolve(UPLOAD_ROOT, cleanPath);

  // Security check: ensure resolved path is strictly inside UPLOAD_ROOT
  if (!fullPath.startsWith(UPLOAD_ROOT)) {
    console.warn(`[Security Warning] Attempted file deletion outside upload directory: ${fileUrlOrPath}`);
    return;
  }

  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch (err) {
    console.error(`Failed to delete local file at ${fullPath}:`, err.message);
  }
}

/**
 * Converts a multer saved file into a public accessible relative URL (local fallback)
 * @param {object} file - Express multer file object
 * @param {string} subfolder - "institutes" | "courses"
 */
function getPublicUrl(file, subfolder) {
  if (!file || !file.filename) return "";
  return `/uploads/${subfolder}/${file.filename}`;
}

/**
 * Uploads file to Cloudinary if credentials are configured,
 * otherwise returns local public URL.
 * @param {object} file - Express multer file object
 * @param {string} subfolder - "institutes" | "courses"
 * @returns {Promise<{ url: string, publicId: string }>}
 */
async function processUploadedFile(file, subfolder) {
  if (!file) return { url: "", publicId: "" };

  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (isCloudinaryConfigured()) {
    try {
      const folder = `edufind/${subfolder}`;
      const result = file.buffer
        ? await uploadBufferToCloudinary(file.buffer, folder)
        : await uploadToCloudinary(file.path, folder);

      return {
        url: result.url,
        publicId: result.publicId,
      };
    } catch (err) {
      if (isServerless) {
        throw new Error(`Cloudinary upload failed in serverless environment: ${err.message}`);
      }
      console.warn("Cloudinary upload failed, falling back to local storage:", err.message);
    }
  } else if (isServerless) {
    throw new Error(
      "Cloudinary credentials are required for image uploads in Vercel serverless deployment."
    );
  }

  return {
    url: getPublicUrl(file, subfolder),
    publicId: "",
  };
}

module.exports = {
  UPLOAD_ROOT,
  safeDeleteFile,
  getPublicUrl,
  processUploadedFile,
};
