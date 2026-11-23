const mongoose = require("mongoose");

const favoriteSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
      index: true,
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      required: [true, "Institute reference is required"],
      index: true,
    },
  },
  { timestamps: true }
);

// Compound unique index to guarantee no duplicate favorites per student-institute pair
favoriteSchema.index({ student: 1, institute: 1 }, { unique: true });

const Favorite = mongoose.model("Favorite", favoriteSchema);

module.exports = Favorite;

