const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/authMiddleware");
const { instituteUpload, courseUpload } = require("../middleware/uploadMiddleware");
const {
  uploadInstituteLogo,
  removeInstituteLogo,
  uploadInstituteCover,
  removeInstituteCover,
  uploadStandaloneCourseImage,
  uploadCourseImage,
  removeCourseImage,
} = require("../controllers/uploadController");

// All upload routes are protected and strictly require institute role
const requireInstitute = [verifyToken, requireRole("institute")];

// Institute Logo
router.post("/institute/logo", requireInstitute, instituteUpload, uploadInstituteLogo);
router.delete("/institute/logo", requireInstitute, removeInstituteLogo);

// Institute Cover Banner
router.post("/institute/cover", requireInstitute, instituteUpload, uploadInstituteCover);
router.delete("/institute/cover", requireInstitute, removeInstituteCover);

// Standalone Course Image (e.g. while creating course)
router.post("/course-image", requireInstitute, courseUpload, uploadStandaloneCourseImage);

// Existing Course Image Upload & Removal
router.post("/course/:courseId", requireInstitute, courseUpload, uploadCourseImage);
router.delete("/course/:courseId", requireInstitute, removeCourseImage);

module.exports = router;

