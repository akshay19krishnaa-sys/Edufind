const mongoose = require("mongoose");

const ENROLLMENT_STATUSES = ["active", "completed", "cancelled"];
const PAYMENT_STATUSES = ["paid", "refunded"];

const enrollmentSchema = new mongoose.Schema(
  {
    enrollmentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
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
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      required: false,
      index: true,
    },
    orderId: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    paymentId: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, "Amount cannot be negative"],
    },
    currency: {
      type: String,
      default: "INR",
      trim: true,
    },
    enrollmentStatus: {
      type: String,
      enum: ENROLLMENT_STATUSES,
      default: "active",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "paid",
      index: true,
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    studentName: {
      type: String,
      default: "",
      trim: true,
    },
    studentEmail: {
      type: String,
      default: "",
      trim: true,
    },
    courseTitle: {
      type: String,
      default: "",
      trim: true,
    },
    instituteName: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

// Enforce single active enrollment per student per course
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

const Enrollment = mongoose.model("Enrollment", enrollmentSchema);

module.exports = Enrollment;
module.exports.ENROLLMENT_STATUSES = ENROLLMENT_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;

