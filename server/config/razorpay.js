const Razorpay = require("razorpay");
const crypto = require("crypto");

let razorpayInstance = null;

function getRazorpayInstance() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error("Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are missing.");
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({ key_id, key_secret });
  }

  return razorpayInstance;
}

/**
 * Verify Razorpay HMAC SHA256 payment signature
 */
function verifyPaymentSignature({ orderId, paymentId, signature }) {
  const key_secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  if (!key_secret || !orderId || !paymentId || !signature) {
    return false;
  }

  try {
    const generatedSignature = crypto
      .createHmac("sha256", key_secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const bufA = Buffer.from(generatedSignature, "utf8");
    const bufB = Buffer.from(signature, "utf8");

    if (bufA.length !== bufB.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufA, bufB);
  } catch (err) {
    return false;
  }
}

/**
 * Check if real Razorpay test credentials are active
 */
function isRazorpayConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET &&
    !process.env.RAZORPAY_KEY_ID.includes("placeholder")
  );
}

module.exports = {
  getRazorpayInstance,
  verifyPaymentSignature,
  isRazorpayConfigured,
};

