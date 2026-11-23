const mongoose = require("mongoose");
const Course = require("../models/Course");
const Institute = require("../models/Institute");
const jwt = require("jsonwebtoken");

const {
  COURSE_STATUSES,
  COURSE_LEVELS,
  COURSE_MODES,
  COURSE_CATEGORIES,
} = Course;

/**
 * Create a new course (Institute only)
 * POST /api/courses
 */
const createCourse = async (req, res) => {
  try {
    const instituteId = req.user?.id;
    if (!instituteId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const {
      title,
      description = "",
      category = "General",
      level = "All Levels",
      duration = "Flexible",
      fees = 0,
      mode = "Offline",
      status = "published",
      image = "",
      imagePublicId = "",
    } = req.body;

    // Validate title
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Course title is required" });
    }

    // Validate fees
    const parsedFees = Number(fees);
    if (isNaN(parsedFees) || parsedFees < 0) {
      return res.status(400).json({ message: "Course fees must be a non-negative number" });
    }

    // Validate level
    if (level && !COURSE_LEVELS.includes(level)) {
      return res.status(400).json({
        message: `Invalid course level. Allowed: ${COURSE_LEVELS.join(", ")}`,
      });
    }

    // Validate mode
    if (mode && !COURSE_MODES.includes(mode)) {
      return res.status(400).json({
        message: `Invalid instruction mode. Allowed: ${COURSE_MODES.join(", ")}`,
      });
    }

    // Validate status for institute (draft or published)
    if (status && !["draft", "published"].includes(status)) {
      return res.status(400).json({
        message: "Status must be either 'draft' or 'published'",
      });
    }

    // Verify institute exists and is active
    const institute = await Institute.findById(instituteId);
    if (!institute) {
      return res.status(404).json({ message: "Institute account not found" });
    }

    if (institute.status === "suspended" || !institute.isActive) {
      return res.status(403).json({
        message: "Your institute account is suspended. You cannot create courses.",
      });
    }

    const trimmedTitle = String(title).trim();

    const course = await Course.create({
      institute: institute._id,
      title: trimmedTitle,
      description: String(description).trim(),
      category: String(category).trim() || "General",
      level: level || "All Levels",
      duration: String(duration).trim() || "Flexible",
      fees: parsedFees,
      mode: mode || "Offline",
      status: status || "published",
      image: String(image).trim(),
      imagePublicId: String(imagePublicId || "").trim(),
    });

    // Synchronize title into Institute.courses array if published
    if (status === "published" && !institute.courses.includes(trimmedTitle)) {
      institute.courses.push(trimmedTitle);
      await institute.save();
    }

    return res.status(201).json({
      message: "Course created successfully",
      course,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({ message: firstError?.message || "Validation failed" });
    }
    return res.status(500).json({ message: "Failed to create course", error: error.message });
  }
};

/**
 * Get all courses created by authenticated institute
 * GET /api/courses/my
 */
const getMyCourses = async (req, res) => {
  try {
    const instituteId = req.user?.id;
    const { status, search } = req.query;

    const query = { institute: instituteId };

    if (status && status !== "all") {
      query.status = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ title: regex }, { category: regex }, { description: regex }];
    }

    const courses = await Course.find(query)
      .populate("institute", "name location isVerified")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: courses.length,
      courses,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch institute courses", error: error.message });
  }
};

/**
 * Get all published courses for public / student browsing
 * GET /api/courses
 */
const getPublicCourses = async (req, res) => {
  try {
    const { search = "", category = "", level = "", mode = "", instituteId = "" } = req.query;

    // Public users can ONLY see published courses
    const query = { status: "published" };

    if (category && category !== "all") {
      query.category = category;
    }

    if (level && level !== "all") {
      query.level = level;
    }

    if (mode && mode !== "all") {
      query.mode = mode;
    }

    if (instituteId && mongoose.Types.ObjectId.isValid(instituteId)) {
      query.institute = instituteId;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
      ];
    }

    const courses = await Course.find(query)
      .populate("institute", "name location isVerified contactEmail contactPhone image")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: courses.length,
      courses,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch courses", error: error.message });
  }
};

/**
 * Get course by ID (Public with preview authorization for owning institute)
 * GET /api/courses/:id
 */
const getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    const course = await Course.findById(id).populate(
      "institute",
      "name description location isVerified contactEmail contactPhone image courses fees duration"
    );

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // If course is not published, check if requesting user is the owning institute
    if (course.status !== "published") {
      let authorized = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ") && process.env.JWT_SECRET) {
        try {
          const token = authHeader.split(" ")[1];
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          if (decoded && decoded.role === "institute" && decoded.id === course.institute._id.toString()) {
            authorized = true;
          }
        } catch {
          authorized = false;
        }
      }

      if (!authorized) {
        return res.status(404).json({ message: "Course not found or is currently not published" });
      }
    }

    return res.status(200).json({ course });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch course details", error: error.message });
  }
};

/**
 * Update course details (Institute only)
 * PUT /api/courses/:id
 */
const updateCourse = async (req, res) => {
  try {
    const instituteId = req.user?.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Ownership check: strictly ensure course belongs to authenticated institute
    if (course.institute.toString() !== instituteId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot modify courses belonging to another institute",
      });
    }

    const {
      title,
      description,
      category,
      level,
      duration,
      fees,
      mode,
      status,
      image,
      imagePublicId,
    } = req.body;

    // Validate title if provided
    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: "Course title cannot be empty" });
      }
      course.title = String(title).trim();
    }

    // Validate fees if provided
    if (fees !== undefined) {
      const parsedFees = Number(fees);
      if (isNaN(parsedFees) || parsedFees < 0) {
        return res.status(400).json({ message: "Course fees must be a non-negative number" });
      }
      course.fees = parsedFees;
    }

    // Validate level if provided
    if (level !== undefined) {
      if (!COURSE_LEVELS.includes(level)) {
        return res.status(400).json({
          message: `Invalid course level. Allowed: ${COURSE_LEVELS.join(", ")}`,
        });
      }
      course.level = level;
    }

    // Validate mode if provided
    if (mode !== undefined) {
      if (!COURSE_MODES.includes(mode)) {
        return res.status(400).json({
          message: `Invalid instruction mode. Allowed: ${COURSE_MODES.join(", ")}`,
        });
      }
      course.mode = mode;
    }

    // Validate status if provided
    if (status !== undefined) {
      if (!["draft", "published"].includes(status)) {
        return res.status(400).json({
          message: "Status must be either 'draft' or 'published'",
        });
      }
      course.status = status;
    }

    if (description !== undefined) course.description = String(description).trim();
    if (category !== undefined) course.category = String(category).trim() || "General";
    if (duration !== undefined) course.duration = String(duration).trim() || "Flexible";
    if (image !== undefined) course.image = String(image).trim();
    if (imagePublicId !== undefined) course.imagePublicId = String(imagePublicId || "").trim();

    await course.save();

    return res.status(200).json({
      message: "Course updated successfully",
      course,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({ message: firstError?.message || "Validation failed" });
    }
    return res.status(500).json({ message: "Failed to update course", error: error.message });
  }
};

/**
 * Publish / Unpublish course status (Institute only)
 * PATCH /api/courses/:id/status
 */
const updateCourseStatus = async (req, res) => {
  try {
    const instituteId = req.user?.id;
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    if (!status || !["draft", "published"].includes(status)) {
      return res.status(400).json({ message: "Status must be 'draft' or 'published'" });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Ownership check
    if (course.institute.toString() !== instituteId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot modify courses belonging to another institute",
      });
    }

    course.status = status;
    await course.save();

    return res.status(200).json({
      message: `Course has been ${status === "published" ? "published" : "moved to draft"}`,
      course,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update course status", error: error.message });
  }
};

/**
 * Delete a course (Institute only)
 * DELETE /api/courses/:id
 */
const deleteCourse = async (req, res) => {
  try {
    const instituteId = req.user?.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Ownership check
    if (course.institute.toString() !== instituteId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot delete courses belonging to another institute",
      });
    }

    await Course.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Course deleted successfully",
      id,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete course", error: error.message });
  }
};

module.exports = {
  createCourse,
  getMyCourses,
  getPublicCourses,
  getCourseById,
  updateCourse,
  updateCourseStatus,
  deleteCourse,
};

