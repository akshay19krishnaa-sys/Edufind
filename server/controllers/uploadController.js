const mongoose = require("mongoose");
const Institute = require("../models/Institute");
const Course = require("../models/Course");
const { safeDeleteFile, processUploadedFile } = require("../utils/fileStorage");

/**
 * Remove sensitive credentials from institute object before sending response
 */
const sanitizeInstitute = (inst) => {
  if (!inst) return null;
  const data = inst.toObject ? inst.toObject() : { ...inst };
  delete data.password;
  return data;
};

/**
 * Upload Institute Logo
 * POST /api/upload/institute/logo
 */
const uploadInstituteLogo = async (req, res) => {
  try {
    const instituteId = req.user?.id || req.user?._id;
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided." });
    }

    const institute = await Institute.findById(instituteId);
    if (!institute) {
      await safeDeleteFile(req.file.path);
      return res.status(404).json({ message: "Institute not found." });
    }

    const oldLogo = institute.logo;
    const oldLogoPublicId = institute.logoPublicId;
    const { url: newLogoUrl, publicId: newLogoPublicId } = await processUploadedFile(req.file, "institutes");

    // Remove old logo if it changed
    if (oldLogo && oldLogo !== newLogoUrl) {
      await safeDeleteFile(oldLogo, oldLogoPublicId);
    }

    institute.logo = newLogoUrl;
    institute.logoPublicId = newLogoPublicId || "";
    // If institute.image is empty or was the old logo, keep it synced
    if (!institute.image || institute.image === oldLogo) {
      institute.image = newLogoUrl;
    }

    await institute.save();

    return res.status(200).json({
      message: "Institute logo uploaded successfully",
      logo: newLogoUrl,
      logoPublicId: newLogoPublicId || "",
      institute: sanitizeInstitute(institute),
    });
  } catch (error) {
    if (req.file) await safeDeleteFile(req.file.path);
    return res.status(500).json({
      message: "Failed to upload institute logo",
      error: error.message,
    });
  }
};

/**
 * Remove Institute Logo
 * DELETE /api/upload/institute/logo
 */
const removeInstituteLogo = async (req, res) => {
  try {
    const instituteId = req.user?.id || req.user?._id;
    const institute = await Institute.findById(instituteId);
    if (!institute) {
      return res.status(404).json({ message: "Institute not found." });
    }

    if (institute.logo || institute.logoPublicId) {
      await safeDeleteFile(institute.logo, institute.logoPublicId);
      institute.logo = "";
      institute.logoPublicId = "";
      if (institute.image === institute.logo) {
        institute.image = institute.coverImage || "";
      }
      await institute.save();
    }

    return res.status(200).json({
      message: "Institute logo removed successfully",
      logo: "",
      institute: sanitizeInstitute(institute),
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to remove institute logo",
      error: error.message,
    });
  }
};

/**
 * Upload Institute Cover / Banner
 * POST /api/upload/institute/cover
 */
const uploadInstituteCover = async (req, res) => {
  try {
    const instituteId = req.user?.id || req.user?._id;
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided." });
    }

    const institute = await Institute.findById(instituteId);
    if (!institute) {
      await safeDeleteFile(req.file.path);
      return res.status(404).json({ message: "Institute not found." });
    }

    const oldCover = institute.coverImage;
    const oldCoverPublicId = institute.coverImagePublicId;
    const { url: newCoverUrl, publicId: newCoverPublicId } = await processUploadedFile(req.file, "institutes");

    if (oldCover && oldCover !== newCoverUrl) {
      await safeDeleteFile(oldCover, oldCoverPublicId);
    }

    institute.coverImage = newCoverUrl;
    institute.coverImagePublicId = newCoverPublicId || "";
    institute.image = newCoverUrl; // keep primary image in sync with cover banner
    await institute.save();

    return res.status(200).json({
      message: "Institute banner uploaded successfully",
      coverImage: newCoverUrl,
      coverImagePublicId: newCoverPublicId || "",
      institute: sanitizeInstitute(institute),
    });
  } catch (error) {
    if (req.file) await safeDeleteFile(req.file.path);
    return res.status(500).json({
      message: "Failed to upload institute banner",
      error: error.message,
    });
  }
};

/**
 * Remove Institute Cover / Banner
 * DELETE /api/upload/institute/cover
 */
const removeInstituteCover = async (req, res) => {
  try {
    const instituteId = req.user?.id || req.user?._id;
    const institute = await Institute.findById(instituteId);
    if (!institute) {
      return res.status(404).json({ message: "Institute not found." });
    }

    if (institute.coverImage || institute.coverImagePublicId) {
      await safeDeleteFile(institute.coverImage, institute.coverImagePublicId);
      institute.coverImage = "";
      institute.coverImagePublicId = "";
      institute.image = institute.logo || "";
      await institute.save();
    }

    return res.status(200).json({
      message: "Institute banner removed successfully",
      coverImage: "",
      institute: sanitizeInstitute(institute),
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to remove institute banner",
      error: error.message,
    });
  }
};

/**
 * Standalone Course Image Upload (used during course creation or editing modal)
 * POST /api/upload/course-image
 */
const uploadStandaloneCourseImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No course image file provided." });
    }

    const { url: imageUrl, publicId: imagePublicId } = await processUploadedFile(req.file, "courses");

    return res.status(200).json({
      message: "Course image uploaded successfully",
      imageUrl,
      imagePublicId: imagePublicId || "",
    });
  } catch (error) {
    if (req.file) await safeDeleteFile(req.file.path);
    return res.status(500).json({
      message: "Failed to upload course image",
      error: error.message,
    });
  }
};

/**
 * Upload or Replace Image for an Existing Course
 * POST /api/upload/course/:courseId
 */
const uploadCourseImage = async (req, res) => {
  try {
    const instituteId = req.user?.id || req.user?._id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      if (req.file) await safeDeleteFile(req.file.path);
      return res.status(400).json({ message: "Invalid course ID" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "No image file provided." });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      await safeDeleteFile(req.file.path);
      return res.status(404).json({ message: "Course not found." });
    }

    // Ownership check: strictly ensure course belongs to authenticated institute
    if (course.institute.toString() !== instituteId.toString()) {
      await safeDeleteFile(req.file.path);
      return res.status(403).json({
        message: "Forbidden: You cannot upload images for another institute's course",
      });
    }

    const oldImage = course.image;
    const oldImagePublicId = course.imagePublicId;
    const { url: newImageUrl, publicId: newImagePublicId } = await processUploadedFile(req.file, "courses");

    if (oldImage && oldImage !== newImageUrl) {
      await safeDeleteFile(oldImage, oldImagePublicId);
    }

    course.image = newImageUrl;
    course.imagePublicId = newImagePublicId || "";
    await course.save();

    return res.status(200).json({
      message: "Course image updated successfully",
      image: newImageUrl,
      imagePublicId: newImagePublicId || "",
      course,
    });
  } catch (error) {
    if (req.file) await safeDeleteFile(req.file.path);
    return res.status(500).json({
      message: "Failed to upload course image",
      error: error.message,
    });
  }
};

/**
 * Remove Image for an Existing Course
 * DELETE /api/upload/course/:courseId
 */
const removeCourseImage = async (req, res) => {
  try {
    const instituteId = req.user?.id || req.user?._id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: "Course not found." });
    }

    // Ownership check
    if (course.institute.toString() !== instituteId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot modify another institute's course",
      });
    }

    if (course.image || course.imagePublicId) {
      await safeDeleteFile(course.image, course.imagePublicId);
      course.image = "";
      course.imagePublicId = "";
      await course.save();
    }

    return res.status(200).json({
      message: "Course image removed successfully",
      image: "",
      course,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to remove course image",
      error: error.message,
    });
  }
};

module.exports = {
  uploadInstituteLogo,
  removeInstituteLogo,
  uploadInstituteCover,
  removeInstituteCover,
  uploadStandaloneCourseImage,
  uploadCourseImage,
  removeCourseImage,
};
