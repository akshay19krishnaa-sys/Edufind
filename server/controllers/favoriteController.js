const mongoose = require("mongoose");
const Favorite = require("../models/Favorite");
const Institute = require("../models/Institute");
const Student = require("../models/Student");

/**
 * Get all favorited institutes for the logged-in student
 * GET /api/favorites
 */
const getMyFavorites = async (req, res) => {
  try {
    const studentId = req.user?.id;
    if (!studentId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const favorites = await Favorite.find({ student: studentId })
      .populate(
        "institute",
        "name description location courses fees duration contactEmail contactPhone image isVerified isActive status"
      )
      .sort({ createdAt: -1 });

    // Filter out any where institute was deleted or deactivated
    const validFavorites = favorites.filter(
      (fav) => fav.institute && fav.institute.status !== "suspended"
    );

    const institutes = validFavorites.map((fav) => fav.institute);

    return res.status(200).json({
      success: true,
      count: validFavorites.length,
      favorites: validFavorites,
      institutes,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch student favorites",
      error: error.message,
    });
  }
};

/**
 * Get array of favorited institute IDs for fast client lookup
 * GET /api/favorites/ids
 */
const getFavoriteIds = async (req, res) => {
  try {
    const studentId = req.user?.id;
    if (!studentId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const favorites = await Favorite.find({ student: studentId }).select("institute");
    const ids = favorites.map((fav) => fav.institute.toString());

    return res.status(200).json({
      success: true,
      favoriteIds: ids,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch favorite IDs",
      error: error.message,
    });
  }
};

/**
 * Check if a single institute is in student's favorites
 * GET /api/favorites/check/:instituteId
 */
const checkFavoriteStatus = async (req, res) => {
  try {
    const studentId = req.user?.id;
    const { instituteId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(instituteId)) {
      return res.status(400).json({ message: "Invalid institute ID" });
    }

    const favorite = await Favorite.findOne({
      student: studentId,
      institute: instituteId,
    });

    return res.status(200).json({
      isFavorite: Boolean(favorite),
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to check favorite status",
      error: error.message,
    });
  }
};

/**
 * Add an institute to student's favorites
 * POST /api/favorites/:instituteId
 */
const addFavorite = async (req, res) => {
  try {
    const studentId = req.user?.id;
    const instituteId = req.params.instituteId || req.body.instituteId;

    if (!instituteId || !mongoose.Types.ObjectId.isValid(instituteId)) {
      return res.status(400).json({ message: "Valid institute ID is required" });
    }

    // Verify student exists and is active
    const student = await Student.findById(studentId);
    if (!student || student.status === "suspended") {
      return res.status(403).json({ message: "Active student account required" });
    }

    // Verify institute exists
    const institute = await Institute.findById(instituteId);
    if (!institute) {
      return res.status(404).json({ message: "Institute not found" });
    }

    // Upsert favorite to safely prevent duplicates
    const favorite = await Favorite.findOneAndUpdate(
      { student: studentId, institute: instituteId },
      { $setOnInsert: { student: studentId, institute: instituteId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate(
      "institute",
      "name description location courses fees duration contactEmail contactPhone image isVerified"
    );

    return res.status(201).json({
      success: true,
      message: `${institute.name} saved to favorites`,
      favorite,
      institute: favorite.institute,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        message: "Institute is already in your favorites",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to add favorite",
      error: error.message,
    });
  }
};

/**
 * Remove an institute from student's favorites
 * DELETE /api/favorites/:instituteId
 */
const removeFavorite = async (req, res) => {
  try {
    const studentId = req.user?.id;
    const instituteId = req.params.instituteId || req.body.instituteId;

    if (!instituteId || !mongoose.Types.ObjectId.isValid(instituteId)) {
      return res.status(400).json({ message: "Valid institute ID is required" });
    }

    const result = await Favorite.findOneAndDelete({
      student: studentId,
      institute: instituteId,
    });

    if (!result) {
      return res.status(200).json({
        success: true,
        message: "Institute was not in favorites",
        removed: false,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Institute removed from favorites",
      removed: true,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to remove favorite",
      error: error.message,
    });
  }
};

module.exports = {
  getMyFavorites,
  getFavoriteIds,
  checkFavoriteStatus,
  addFavorite,
  removeFavorite,
};

