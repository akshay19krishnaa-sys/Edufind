const mongoose = require("mongoose");

const COURSE_STATUSES = ["draft", "published", "pending", "rejected", "hidden"];
const COURSE_LEVELS = ["Beginner", "Intermediate", "Advanced", "All Levels"];
const COURSE_MODES = ["Online", "Offline", "Hybrid"];
const COURSE_CATEGORIES = [
  "Web Development",
  "Data Science & AI",
  "Cloud & DevOps",
  "Mobile App Development",
  "Cybersecurity",
  "UI/UX Design",
  "Business & Management",
  "Programming & Engineering",
  "General",
];

const courseSchema = new mongoose.Schema(
  {
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      required: [true, "Institute reference is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
      index: true,
    },
    fees: {
      type: Number,
      default: 0,
      min: [0, "Fees cannot be negative"],
    },
    duration: {
      type: String,
      default: "Flexible",
      trim: true,
    },
    level: {
      type: String,
      enum: {
        values: COURSE_LEVELS,
        message: "Invalid course level",
      },
      default: "All Levels",
    },
    mode: {
      type: String,
      enum: {
        values: COURSE_MODES,
        message: "Invalid mode of instruction",
      },
      default: "Offline",
      index: true,
    },
    image: {
      type: String,
      default: "",
    },
    imagePublicId: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: COURSE_STATUSES,
        message: "Invalid course status",
      },
      default: "published",
      index: true,
    },
    rejectionNotes: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Course = mongoose.model("Course", courseSchema);

module.exports = Course;
module.exports.COURSE_STATUSES = COURSE_STATUSES;
module.exports.COURSE_LEVELS = COURSE_LEVELS;
module.exports.COURSE_MODES = COURSE_MODES;
module.exports.COURSE_CATEGORIES = COURSE_CATEGORIES;
