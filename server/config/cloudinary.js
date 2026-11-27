const cloudinary = require("cloudinary").v2;
const fs = require("fs");

/**
 * Configure Cloudinary using environment variables
 */
function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const cloudinaryUrl = process.env.CLOUDINARY_URL;

  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    return true;
  }

  if (cloudinaryUrl) {
    // Cloudinary automatically picks up CLOUDINARY_URL if set, but we also ensure secure: true
    cloudinary.config({
      secure: true,
    });
    return true;
  }

  return false;
}

const isConfigured = configureCloudinary();

/**
 * Check if Cloudinary is configured
 */
function isCloudinaryConfigured() {
  const config = cloudinary.config();
  return Boolean(config.cloud_name && config.api_key && config.api_secret);
}

/**
 * Upload a local file to Cloudinary with automatic cleanup of the local file
 * @param {string} localFilePath - Path to the temporary file on disk
 * @param {string} folder - Target folder in Cloudinary (e.g. "edufind/institutes")
 * @returns {Promise<{ url: string, publicId: string }>}
 */
async function uploadToCloudinary(localFilePath, folder = "edufind") {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary is not properly configured. Please check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env."
    );
  }

  try {
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder,
      resource_type: "image",
      transformation: [
        { quality: "auto" },
        { fetch_format: "auto" },
      ],
    });

    return {
      url: result.secure_url || result.url,
      publicId: result.public_id,
    };
  } finally {
    // Always clean up the temporary local file
    try {
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
    } catch (cleanupErr) {
      console.warn("Failed to delete local temp file after upload:", cleanupErr.message);
    }
  }
}

/**
 * Upload an in-memory file buffer directly to Cloudinary (ideal for Vercel Serverless)
 * @param {Buffer} fileBuffer - Multer memoryStorage buffer
 * @param {string} folder - Target folder in Cloudinary (e.g. "edufind/institutes")
 * @returns {Promise<{ url: string, publicId: string }>}
 */
function uploadBufferToCloudinary(fileBuffer, folder = "edufind") {
  if (!isCloudinaryConfigured()) {
    return Promise.reject(
      new Error(
        "Cloudinary is not properly configured. Please check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
      )
    );
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [
          { quality: "auto" },
          { fetch_format: "auto" },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve({
          url: result.secure_url || result.url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
}

/**
 * Delete an image asset from Cloudinary by its public ID
 * @param {string} publicId - Cloudinary public ID
 */
async function deleteFromCloudinary(publicId) {
  if (!publicId || typeof publicId !== "string") return;
  if (!isCloudinaryConfigured()) return;

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
  } catch (err) {
    console.warn(`Failed to destroy Cloudinary asset with public ID ${publicId}:`, err.message);
  }
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadToCloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};

