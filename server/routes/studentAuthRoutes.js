const express = require("express");
const router = express.Router();

const {
  registerStudent,
  loginStudent,
  getStudentProfile,
  updateStudentProfile,
  changePassword,
} = require("../controllers/studentAuthController");
const { verifyToken, requireRole } = require("../middleware/authMiddleware");

// Public routes
router.post("/register", registerStudent);
router.post("/login", loginStudent);

// Protected student routes
router.get("/me", verifyToken, requireRole("student"), getStudentProfile);
router.put("/profile", verifyToken, requireRole("student"), updateStudentProfile);
router.put("/change-password", verifyToken, requireRole("student"), changePassword);

module.exports = router;
