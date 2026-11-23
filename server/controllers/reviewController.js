const mongoose = require("mongoose");
const Review = require("../models/Review");
const Institute = require("../models/Institute");
const Student = require("../models/Student");
const jwt = require("jsonwebtoken");

/**
 * Recalculate and update aggregate rating summary on Institute model
 */
const updateInstituteRatingSummary = async (instituteId) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(instituteId)) return null;

    const stats = await Review.aggregate([
      {
        $match: {
          institute: new mongoose.Types.ObjectId(instituteId),
          status: "published",
        },
      },
      {
        $group: {
          _id: "$institute",
          averageRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      const avg = Math.round(stats[0].averageRating * 10) / 10;
      const count = stats[0].reviewCount;
      await Institute.findByIdAndUpdate(instituteId, {
        rating: avg,
        reviewCount: count,
      });
      return { rating: avg, reviewCount: count };
    } else {
      await Institute.findByIdAndUpdate(instituteId, {
        rating: 0,
        reviewCount: 0,
      });
      return { rating: 0, reviewCount: 0 };
    }
  } catch (err) {
    console.error("Failed to update institute rating summary:", err.message);
    return null;
  }
};

/**
 * Helper to compute detailed rating summary (average, count, star distribution)
 */
const getRatingSummaryForInstitute = async (instituteId) => {
  const [aggregateStats, distributionStats] = await Promise.all([
    Review.aggregate([
      {
        $match: {
          institute: new mongoose.Types.ObjectId(instituteId),
          status: "published",
        },
      },
      {
        $group: {
          _id: "$institute",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
    Review.aggregate([
      {
        $match: {
          institute: new mongoose.Types.ObjectId(instituteId),
          status: "published",
        },
      },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const totalReviews = aggregateStats.length > 0 ? aggregateStats[0].totalReviews : 0;
  const averageRating =
    aggregateStats.length > 0 ? Math.round(aggregateStats[0].averageRating * 10) / 10 : 0;

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const percentages = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  distributionStats.forEach((item) => {
    if (distribution.hasOwnProperty(item._id)) {
      distribution[item._id] = item.count;
      percentages[item._id] = totalReviews > 0 ? Math.round((item.count / totalReviews) * 100) : 0;
    }
  });

  return {
    averageRating,
    totalReviews,
    distribution,
    percentages,
  };
};

/**
 * Get all published reviews for an institute (Public with optional user inspection)
 * GET /api/reviews/institute/:instituteId
 */
const getInstituteReviews = async (req, res) => {
  try {
    const { instituteId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(instituteId)) {
      return res.status(400).json({ message: "Invalid institute ID" });
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    // Check if authenticated student sent a token
    let requestingStudentId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ") && process.env.JWT_SECRET) {
      try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded && decoded.role === "student") {
          requestingStudentId = decoded.id;
        }
      } catch {
        // Ignore optional token decode errors
      }
    }

    const [totalCount, reviews, summary, userReview] = await Promise.all([
      Review.countDocuments({ institute: instituteId, status: "published" }),
      Review.find({ institute: instituteId, status: "published" })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .select("-__v"),
      getRatingSummaryForInstitute(instituteId),
      requestingStudentId
        ? Review.findOne({
            institute: instituteId,
            student: requestingStudentId,
          })
        : null,
    ]);

    return res.status(200).json({
      success: true,
      reviews,
      summary,
      pagination: {
        total: totalCount,
        page: pageNum,
        pages: Math.ceil(totalCount / limitNum) || 1,
        limit: limitNum,
      },
      userReview: userReview || null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch institute reviews",
      error: error.message,
    });
  }
};

/**
 * Submit a new review for an institute (Student only)
 * POST /api/reviews/institute/:instituteId
 */
const createReview = async (req, res) => {
  try {
    const studentId = req.user?.id;
    const { instituteId } = req.params;
    const { rating, title = "", comment } = req.body;

    if (!studentId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!mongoose.Types.ObjectId.isValid(instituteId)) {
      return res.status(400).json({ message: "Invalid institute ID" });
    }

    // Validate rating
    const numRating = Number(rating);
    if (!rating || isNaN(numRating) || numRating < 1 || numRating > 5 || !Number.isInteger(numRating)) {
      return res.status(400).json({
        message: "Rating must be an integer between 1 and 5 stars",
      });
    }

    // Validate comment text
    if (!comment || typeof comment !== "string" || comment.trim().length < 5) {
      return res.status(400).json({
        message: "Review comment must be at least 5 characters long",
      });
    }

    if (comment.trim().length > 1500) {
      return res.status(400).json({
        message: "Review comment cannot exceed 1500 characters",
      });
    }

    // Verify student exists and is active
    const student = await Student.findById(studentId);
    if (!student || student.status === "suspended") {
      return res.status(403).json({ message: "Active student account required" });
    }

    // Verify target institute exists
    const institute = await Institute.findById(instituteId);
    if (!institute) {
      return res.status(404).json({ message: "Institute not found" });
    }

    if (institute.status === "suspended" || !institute.isActive) {
      return res.status(400).json({
        message: "This institute is currently suspended and not accepting reviews",
      });
    }

    // Check for existing review by this student for this institute
    const existing = await Review.findOne({
      student: studentId,
      institute: instituteId,
    });

    if (existing) {
      return res.status(409).json({
        message: "You have already reviewed this institute. You can edit your existing review.",
        review: existing,
      });
    }

    const review = await Review.create({
      student: student._id,
      institute: institute._id,
      studentName: student.name,
      rating: numRating,
      title: String(title).trim().slice(0, 120),
      comment: comment.trim(),
      status: "published",
    });

    // Update aggregate rating on Institute
    await updateInstituteRatingSummary(instituteId);
    const summary = await getRatingSummaryForInstitute(instituteId);

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review,
      summary,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already reviewed this institute. You can edit your existing review.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to submit review",
      error: error.message,
    });
  }
};

/**
 * Edit an existing review (Author student only)
 * PUT /api/reviews/:id
 */
const updateReview = async (req, res) => {
  try {
    const studentId = req.user?.id;
    const { id } = req.params;
    const { rating, title, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid review ID" });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Security check: only author student can edit their own review
    if (review.student.toString() !== studentId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot modify another student's review",
      });
    }

    // Validate rating if provided
    if (rating !== undefined) {
      const numRating = Number(rating);
      if (isNaN(numRating) || numRating < 1 || numRating > 5 || !Number.isInteger(numRating)) {
        return res.status(400).json({
          message: "Rating must be an integer between 1 and 5 stars",
        });
      }
      review.rating = numRating;
    }

    // Validate comment if provided
    if (comment !== undefined) {
      if (typeof comment !== "string" || comment.trim().length < 5) {
        return res.status(400).json({
          message: "Review comment must be at least 5 characters long",
        });
      }
      if (comment.trim().length > 1500) {
        return res.status(400).json({
          message: "Review comment cannot exceed 1500 characters",
        });
      }
      review.comment = comment.trim();
    }

    if (title !== undefined) {
      review.title = String(title).trim().slice(0, 120);
    }

    await review.save();

    // Recalculate summary
    await updateInstituteRatingSummary(review.institute);
    const summary = await getRatingSummaryForInstitute(review.institute);

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      review,
      summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update review",
      error: error.message,
    });
  }
};

/**
 * Delete a review (Author student only)
 * DELETE /api/reviews/:id
 */
const deleteReview = async (req, res) => {
  try {
    const studentId = req.user?.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid review ID" });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Security check: only author student can delete their own review
    if (review.student.toString() !== studentId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You cannot delete another student's review",
      });
    }

    const instituteId = review.institute;
    await Review.findByIdAndDelete(id);

    // Recalculate summary
    await updateInstituteRatingSummary(instituteId);
    const summary = await getRatingSummaryForInstitute(instituteId);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
      summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete review",
      error: error.message,
    });
  }
};

/**
 * Get all reviews authored by the logged-in student (Student only)
 * GET /api/reviews/my
 */
const getMyReviews = async (req, res) => {
  try {
    const studentId = req.user?.id;
    if (!studentId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const reviews = await Review.find({ student: studentId })
      .populate("institute", "name location image isVerified")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch student reviews",
      error: error.message,
    });
  }
};

module.exports = {
  updateInstituteRatingSummary,
  getRatingSummaryForInstitute,
  getInstituteReviews,
  createReview,
  updateReview,
  deleteReview,
  getMyReviews,
};

