const express = require("express");
const jwt = require("jsonwebtoken");
const { handleChat } = require("../controllers/chatController");

const router = express.Router();

/**
 * Optional JWT verification middleware for /api/chat.
 * - Allows public institute/course discovery without a token.
 * - Derives req.user strictly from verified JWT when a Bearer token is provided.
 * - Never trusts any studentId supplied in req.body.
 */
function optionalStudentAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
  } catch (err) {
    req.user = null;
    req.authError = err.name === "TokenExpiredError" ? "expired" : "invalid";
  }

  return next();
}

router.post("/", optionalStudentAuth, handleChat);

module.exports = router;
