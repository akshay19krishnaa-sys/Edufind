const express = require("express");
const router = express.Router();

const {
  getMyFavorites,
  getFavoriteIds,
  checkFavoriteStatus,
  addFavorite,
  removeFavorite,
} = require("../controllers/favoriteController");
const { verifyToken, requireRole } = require("../middleware/authMiddleware");

// All favorite routes require an authenticated student
router.use(verifyToken, requireRole("student"));

router.get("/", getMyFavorites);
router.get("/ids", getFavoriteIds);
router.get("/check/:instituteId", checkFavoriteStatus);
router.post("/:instituteId", addFavorite);
router.post("/", addFavorite);
router.delete("/:instituteId", removeFavorite);

module.exports = router;

