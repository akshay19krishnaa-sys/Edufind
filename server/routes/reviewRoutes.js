const express = require("express");
const router = express.Router();

const {
  getInstituteReviews,
  createReview,
  updateReview,
  deleteReview,
  getMyReviews,
} = require("../controllers/reviewController");
const { verifyToken, requireRole } = require("../middleware/authMiddleware");

// Public endpoints
router.get("/institute/:instituteId", getInstituteReviews);

// Protected student endpoints
router.get("/my", verifyToken, requireRole("student"), getMyReviews);
router.post("/institute/:instituteId", verifyToken, requireRole("student"), createReview);
router.put("/:id", verifyToken, requireRole("student"), updateReview);
router.delete("/:id", verifyToken, requireRole("student"), deleteReview);

module.exports = router;

