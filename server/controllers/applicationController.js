const mongoose = require("mongoose");
const Application = require("../models/Application");
const Institute = require("../models/Institute");
const Student = require("../models/Student");
const Course = require("../models/Course");

/**
 * Submit a new admission application (Student only)
 * POST /api/applications
 */
const applyToInstitute = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { instituteId, courseId, course, statement } = req.body;

    if (!instituteId && !courseId) {
      return res.status(400).json({ message: "Course ID or Institute ID is required" });
    }

    // Verify student exists and is active
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student account not found" });
    }

    if (!student.isActive || student.status === "suspended") {
      return res.status(403).json({ message: "Your student account is suspended or inactive" });
    }

    let resolvedInstituteId = null;
    let resolvedCourseId = null;
    let selectedCourseTitle = "General Admission";

    // 1. If courseId is provided, resolve directly from Course model
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }

      const courseObj = await Course.findById(courseId);
      if (!courseObj) {
        return res.status(404).json({ message: "Course not found" });
      }

      if (courseObj.status !== "published") {
        return res.status(400).json({
          message: "This course is currently not published or accepting applications",
        });
      }

      resolvedCourseId = courseObj._id;
      selectedCourseTitle = courseObj.title;
      resolvedInstituteId = courseObj.institute;
    } else {
      // 2. Legacy / institute-first fallback
      if (!mongoose.Types.ObjectId.isValid(instituteId)) {
        return res.status(400).json({ message: "Invalid institute ID" });
      }

      resolvedInstituteId = instituteId;
      if (course && String(course).trim()) {
        selectedCourseTitle = String(course).trim();
      }

      // Check if a published Course record exists for this institute matching the title
      const matchedCourse = await Course.findOne({
        institute: instituteId,
        title: selectedCourseTitle,
      });

      if (matchedCourse) {
        resolvedCourseId = matchedCourse._id;
      }
    }

    // Verify target institute exists and is active
    const institute = await Institute.findById(resolvedInstituteId);
    if (!institute) {
      return res.status(404).json({ message: "Institute not found" });
    }

    if (!institute.isActive || institute.status === "suspended") {
      return res.status(400).json({
        message: "This institute is currently suspended and not accepting applications",
      });
    }

    // Duplicate application check:
    // If courseId exists, ensure student hasn't applied to this exact course
    if (resolvedCourseId) {
      const existingApp = await Application.findOne({
        student: studentId,
        courseId: resolvedCourseId,
      });

      if (existingApp) {
        return res.status(409).json({
          message: "You have already submitted an application to this course",
          application: existingApp,
        });
      }
    } else {
      // For applications without courseId (institute-level / title-based), check student + institute
      const existingApp = await Application.findOne({
        student: studentId,
        institute: resolvedInstituteId,
        $or: [
          { course: selectedCourseTitle },
          { courseId: { $exists: false } },
          { courseId: null },
        ],
      });

      if (existingApp) {
        return res.status(409).json({
          message: "You have already submitted an application to this institute",
          application: existingApp,
        });
      }
    }

    const applicationPayload = {
      student: student._id,
      institute: institute._id,
      courseId: resolvedCourseId || undefined,
      course: selectedCourseTitle,
      status: "pending",
      fullName: student.name,
      email: student.email,
      phone: student.phone,
      qualification: student.qualification || "",
      statement: statement ? String(statement).trim() : "",
    };

    const application = await Application.create(applicationPayload);
    await application.populate(
      "institute",
      "name location image contactEmail contactPhone courses fees duration isVerified"
    );
    if (resolvedCourseId) {
      await application.populate("courseId", "title category level duration fees mode status");
    }

    return res.status(201).json({
      message: "Application submitted successfully",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already submitted an application to this course",
      });
    }

    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({
        message: firstError?.message || "Validation failed",
      });
    }

    return res.status(500).json({
      message: "Failed to submit application",
      error: error.message,
    });
  }
};

/**
 * Get all applications submitted by the logged-in student (Student only)
 * GET /api/applications/my
 */
const getMyApplications = async (req, res) => {
  try {
    const studentId = req.user.id;

    const applications = await Application.find({ student: studentId })
      .populate(
        "institute",
        "name location image contactEmail contactPhone courses fees duration isVerified"
      )
      .populate("courseId", "title category level duration fees mode status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: applications.length,
      applications,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch student applications",
      error: error.message,
    });
  }
};

/**
 * Check if the student has applied to a specific institute or course
 * GET /api/applications/check/:instituteId
 */
const checkApplicationStatus = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { instituteId } = req.params;
    const { courseId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(instituteId)) {
      return res.status(400).json({ message: "Invalid institute ID" });
    }

    const query = { student: studentId, institute: instituteId };
    if (courseId && mongoose.Types.ObjectId.isValid(courseId)) {
      query.courseId = courseId;
    }

    const application = await Application.findOne(query)
      .populate(
        "institute",
        "name location image contactEmail contactPhone courses fees duration isVerified"
      )
      .populate("courseId", "title category level duration fees mode status");

    return res.status(200).json({
      hasApplied: Boolean(application),
      application: application || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to check application status",
      error: error.message,
    });
  }
};

/**
 * Check if the student has applied to a specific course
 * GET /api/applications/check-course/:courseId
 */
const checkCourseApplicationStatus = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    const application = await Application.findOne({
      student: studentId,
      courseId: courseId,
    })
      .populate(
        "institute",
        "name location image contactEmail contactPhone courses fees duration isVerified"
      )
      .populate("courseId", "title category level duration fees mode status");

    return res.status(200).json({
      hasApplied: Boolean(application),
      application: application || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to check course application status",
      error: error.message,
    });
  }
};

/**
 * Get all applications received by the logged-in institute (Institute only)
 * GET /api/applications/institute
 */
const getInstituteApplications = async (req, res) => {
  try {
    const instituteId = req.user.id;

    const applications = await Application.find({ institute: instituteId })
      .populate("student", "name email phone gender qualification profileImage")
      .populate("courseId", "title category level duration fees mode status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: applications.length,
      applications,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch institute applications",
      error: error.message,
    });
  }
};

/**
 * Accept or Reject an application (Institute only)
 * PATCH /api/applications/:id/status
 */
const updateApplicationStatus = async (req, res) => {
  try {
    const instituteId = req.user.id;
    const { id } = req.params;
    const { status, decisionNotes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid application ID" });
    }

    if (!status || !["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be either 'accepted' or 'rejected'",
      });
    }

    const application = await Application.findById(id);

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Security check: strictly verify this application belongs to the authenticated institute
    if (application.institute.toString() !== instituteId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot modify applications belonging to another institute",
      });
    }

    // Gracefully handle repeated identical status updates
    if (
      application.status === status &&
      (decisionNotes === undefined || String(decisionNotes).trim() === (application.decisionNotes || ""))
    ) {
      await application.populate(
        "student",
        "name email phone gender qualification profileImage"
      );
      await application.populate("courseId", "title category level duration fees mode status");
      return res.status(200).json({
        message: `Application is already ${status}`,
        application,
      });
    }

    application.status = status;
    application.decisionDate = new Date();
    if (decisionNotes !== undefined) {
      application.decisionNotes = String(decisionNotes).trim();
    }

    await application.save();
    await application.populate(
      "student",
      "name email phone gender qualification profileImage"
    );
    await application.populate("courseId", "title category level duration fees mode status");

    return res.status(200).json({
      message: `Application has been ${status}`,
      application,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update application status",
      error: error.message,
    });
  }
};

module.exports = {
  applyToInstitute,
  getMyApplications,
  checkApplicationStatus,
  checkCourseApplicationStatus,
  getInstituteApplications,
  updateApplicationStatus,
};
