const { GoogleGenAI } = require("@google/genai");
const { buildChatContext } = require("../utils/chatContextBuilder");

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 10;
const MAX_HISTORY_ITEM_LENGTH = 2000;

// In-memory sliding-window rate limiter (per IP / authenticated student)
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateLimitStore = new Map();

function checkRateLimit(key) {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  // Periodic cleanup to avoid unbounded map growth
  if (rateLimitStore.size > 500) {
    for (const [entryKey, timestamps] of rateLimitStore.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        rateLimitStore.delete(entryKey);
      } else {
        rateLimitStore.set(entryKey, active);
      }
    }
  }

  const timestamps = (rateLimitStore.get(key) || []).filter((t) => t > windowStart);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  timestamps.push(now);
  rateLimitStore.set(key, timestamps);
  return true;
}

/**
 * Sanitizes and bounds conversation history from the client.
 */
function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];

  return rawHistory
    .slice(-MAX_HISTORY_ITEMS)
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        (item.role === "user" || item.role === "assistant" || item.role === "model") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .map((item) => ({
      role: item.role === "user" ? "user" : "model",
      parts: [{ text: item.content.trim().slice(0, MAX_HISTORY_ITEM_LENGTH) }],
    }));
}

/**
 * Builds strict grounding system instructions using real MongoDB context.
 */
function buildSystemInstruction(context) {
  const contextPayload = {
    verifiedInstitutes: context.institutes,
    publishedCourses: context.courses,
    studentRecords: context.studentContext,
    authRequiredForPrivateData: context.authRequiredForPrivateData,
    isAuthenticatedStudent: context.isAuthenticatedStudent,
  };

  return `You are EduFind AI, the official smart education assistant for EduFind (an institute discovery and course enrollment platform).

STRICT GROUNDING & ACCURACY RULES:
1. You MUST ONLY state institute names, course titles, course fees (in INR / ₹), durations, modes, ratings, locations, and student application/enrollment statuses that appear explicitly in the VERIFIED DATABASE CONTEXT below or in the earlier messages of this conversation.
2. NEVER invent, guess, or fabricate institute names, course fees, ratings, review counts, or application statuses.
3. NEVER claim a course or institute exists on EduFind if it is not present in the VERIFIED DATABASE CONTEXT. If no matching institute or course is found in the context, clearly say so and suggest browsing /institutes or /courses.
4. If "authRequiredForPrivateData" is true (meaning the user asked about their personal applications/enrollments/status while not signed in as a student), politely tell them to sign in to their Student account at /login to view their personal application or enrollment status.
5. If "studentRecords" is provided, use ONLY that student's own application and enrollment records. Never reference other students.
6. For admissions workflow questions: explain that students browse published courses on /courses or /institutes, submit an admission application on the course or institute page, track approval status in their Student Dashboard (/student/dashboard), and complete Razorpay fee payment on the Course Detail page to confirm enrollment.
7. Language support: Respond in the same language as the user (English or Malayalam). Keep responses concise, helpful, structured with bullet points when comparing courses/institutes, and always show fees as ₹<amount>.

VERIFIED DATABASE CONTEXT (JSON):
${JSON.stringify(contextPayload, null, 2)}`;
}

/**
 * POST /api/chat
 * Public for institute/course/general discovery; JWT-authenticated for personal student data.
 */
const handleChat = async (req, res) => {
  try {
    // 1. Rate limiting (keyed by verified user ID or client IP)
    const clientIp =
      req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
      req.ip ||
      "unknown";
    const rateKey = req.user?.id ? `user:${req.user.id}` : `ip:${clientIp}`;

    if (!checkRateLimit(rateKey)) {
      return res.status(429).json({
        success: false,
        message: "Too many messages sent in a short time. Please wait a minute and try again.",
      });
    }

    // 2. Input validation
    const { message, history } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message before sending.",
      });
    }

    const cleanMessage = message.trim();
    if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Message is too long. Maximum allowed length is ${MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    if (history !== undefined && !Array.isArray(history)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history format.",
      });
    }

    // 3. Check Gemini API key configuration (server-side only)
    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!apiKey || apiKey.includes("your_gemini_api_key")) {
      return res.status(503).json({
        success: false,
        message: "EduFind AI Assistant is currently unavailable because the AI service is not configured.",
      });
    }

    // 4. Retrieve controlled MongoDB context
    const sanitizedHistory = sanitizeHistory(history);
    const context = await buildChatContext({
      message: cleanMessage,
      history: Array.isArray(history) ? history.slice(-MAX_HISTORY_ITEMS) : [],
      user: req.user || null,
    });

    // If user sent an expired/invalid token AND asked for private data, prompt re-login cleanly
    if (context.authRequiredForPrivateData && req.authError) {
      return res.status(401).json({
        success: false,
        message: "Your student session has expired. Please sign in again to check your application status.",
      });
    }

    // 5. Call Google Gemini via official @google/genai SDK
    const ai = new GoogleGenAI({ apiKey });
    const contents = [
      ...sanitizedHistory,
      { role: "user", parts: [{ text: cleanMessage }] },
    ];

    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(context),
        temperature: 0.3,
        maxOutputTokens: 800,
      },
    });

    const replyText =
      response?.text?.trim() ||
      "I could not generate a response right now. Please try rephrasing your question.";

    return res.status(200).json({
      success: true,
      reply: replyText,
      model: modelName,
      authRequired: context.authRequiredForPrivateData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("AI Chat Error:", error?.message || error);

    const status = error?.status || error?.statusCode;
    if (status === 429) {
      return res.status(429).json({
        success: false,
        message: "The AI assistant is temporarily busy. Please try again in a few moments.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to reach the AI assistant right now. Please try again shortly.",
    });
  }
};

module.exports = {
  handleChat,
};
