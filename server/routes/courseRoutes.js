const express = require("express");
const router = express.Router();

const {
  createCourse,
  getMyCourses,
  getPublicCourses,
  getCourseById,
  updateCourse,
  updateCourseStatus,
  deleteCourse,
} = require("../controllers/courseController");
const { verifyToken, requireRole } = require("../middleware/authMiddleware");

// Public browsing endpoints
router.get("/", getPublicCourses);

// Protected institute course management endpoints (must be before /:id)
router.post("/", verifyToken, requireRole("institute"), createCourse);
router.get("/my", verifyToken, requireRole("institute"), getMyCourses);

// Single course details (Public with preview authorization for owning institute)
router.get("/:id", getCourseById);

// Protected institute course modification
router.put("/:id", verifyToken, requireRole("institute"), updateCourse);
router.patch("/:id/status", verifyToken, requireRole("institute"), updateCourseStatus);
router.delete("/:id", verifyToken, requireRole("institute"), deleteCourse);

module.exports = router;

