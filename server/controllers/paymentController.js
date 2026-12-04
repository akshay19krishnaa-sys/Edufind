const crypto = require("crypto");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const Student = require("../models/Student");
const Institute = require("../models/Institute");
const Transaction = require("../models/Transaction");
const Enrollment = require("../models/Enrollment");
const {
  getRazorpayInstance,
  verifyPaymentSignature,
  isRazorpayConfigured,
} = require("../config/razorpay");

/**
 * Helper to generate secure test signature for test environment verification
 */
function generateTestSignature(orderId, paymentId) {
  const secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  return crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

/**
 * 1. Create Razorpay Order
 * POST /api/payments/create-order
 * Protected: Student only
 */
const createCoursePaymentOrder = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;
    const { courseId } = req.body;

    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ message: "A valid Course ID is required" });
    }

    // Fetch course directly from MongoDB - NEVER trust frontend amount
    const course = await Course.findById(courseId).populate("institute", "name location");
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    if (course.status !== "published") {
      return res.status(400).json({
        message: "This course is currently not open for admissions/enrollment.",
      });
    }

    // Check if student is already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      enrollmentStatus: "active",
    });

    if (existingEnrollment) {
      return res.status(400).json({
        message: "You are already enrolled in this course.",
        alreadyEnrolled: true,
        enrollmentId: existingEnrollment.enrollmentId,
      });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student account not found." });
    }

    // Ensure fee is positive
    const courseFee = Number(course.fees) || 0;
    if (courseFee <= 0) {
      return res.status(400).json({
        message: "Course fee must be greater than zero for paid enrollment.",
      });
    }

    // Convert INR to Paise (1 INR = 100 Paise)
    const amountInPaise = Math.round(courseFee * 100);
    const receiptId = `rcpt_${Date.now()}_${studentId.toString().slice(-4)}`;

    let order;
    const isLiveGateway = isRazorpayConfigured();

    if (isLiveGateway) {
      const razorpay = getRazorpayInstance();
      order = await razorpay.orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt: receiptId,
        notes: {
          courseId: course._id.toString(),
          studentId: studentId.toString(),
          instituteId: (course.institute?._id || course.institute).toString(),
        },
      });
    } else {
      // Reject simulated orders in production
      if (process.env.NODE_ENV === "production") {
        return res.status(503).json({
          message: "Live payment gateway is not configured for production deployment.",
        });
      }

      // Deterministic Razorpay Test Mode Order
      const testOrderId = `order_test_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      order = {
        id: testOrderId,
        amount: amountInPaise,
        currency: "INR",
        receipt: receiptId,
        status: "created",
      };
    }

    // Record initial pending transaction
    await Transaction.create({
      transactionId: `TXN_PEND_${order.id}`,
      orderId: order.id,
      student: studentId,
      institute: course.institute?._id || course.institute,
      course: course._id,
      studentName: student.name || "Student",
      instituteName: course.institute?.name || "Partner Institute",
      courseTitle: course.title,
      purpose: `Course Enrollment: ${course.title}`,
      amount: courseFee,
      currency: "INR",
      paymentMethod: "UPI / Card / NetBanking",
      paymentGateway: "Razorpay",
      status: "pending",
    });

    return res.status(200).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
      isTestMode: !isLiveGateway,
      course: {
        id: course._id,
        title: course.title,
        fees: courseFee,
        duration: course.duration,
        category: course.category,
        instituteName: course.institute?.name || "Partner Institute",
      },
      student: {
        name: student.name || "",
        email: student.email || "",
        phone: student.phone || "",
      },
    });
  } catch (error) {
    console.error("Payment Order Creation Error:", error);
    return res.status(500).json({
      message: "Failed to initialize course payment order",
      error: error.message,
    });
  }
};

/**
 * 2. Verify Payment & Confirm Enrollment
 * POST /api/payments/verify
 * Protected: Student only
 */
const verifyCoursePayment = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;
    const {
      courseId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!courseId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        message: "Payment verification details are incomplete (order ID, payment ID, or signature missing).",
      });
    }

    // 1. Check for duplicate enrollment or idempotent replay
    const existingEnrollment = await Enrollment.findOne({
      $or: [
        { paymentId: razorpay_payment_id },
        { orderId: razorpay_order_id },
        { student: studentId, course: courseId, enrollmentStatus: "active" },
      ],
    })
      .populate("course", "title fees duration level mode")
      .populate("institute", "name location");

    if (existingEnrollment) {
      return res.status(200).json({
        success: true,
        message: "Payment already verified and enrollment confirmed.",
        alreadyEnrolled: true,
        enrollment: existingEnrollment,
      });
    }

    // 2. Verify backend signature securely
    const isLiveGateway = isRazorpayConfigured();

    // In production, reject simulated test orders
    if (process.env.NODE_ENV === "production" && (!isLiveGateway || razorpay_order_id.startsWith("order_test_"))) {
      return res.status(403).json({
        success: false,
        message: "Simulated test mode payments cannot be verified in production.",
      });
    }

    let isValidSignature = false;

    if (isLiveGateway) {
      isValidSignature = verifyPaymentSignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });
    } else {
      // Test mode signature validation
      const expectedTestSignature = generateTestSignature(razorpay_order_id, razorpay_payment_id);
      isValidSignature =
        razorpay_signature === expectedTestSignature ||
        verifyPaymentSignature({
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          signature: razorpay_signature,
        });
    }

    // 3. Signature verification failure handling
    if (!isValidSignature) {
      // Mark transaction as failed
      await Transaction.findOneAndUpdate(
        { orderId: razorpay_order_id },
        {
          status: "failed",
          transactionId: razorpay_payment_id,
        }
      );

      return res.status(400).json({
        success: false,
        message: "Payment verification failed: Invalid transaction signature.",
      });
    }

    // 4. Fetch Course & Institute to get authoritative amount
    const course = await Course.findById(courseId).populate("institute", "name location");
    if (!course) {
      return res.status(404).json({ message: "Course record not found." });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student record not found." });
    }

    const courseFee = Number(course.fees) || 0;

    // 5. Update or record completed Transaction
    let transaction = await Transaction.findOne({ orderId: razorpay_order_id });
    if (transaction) {
      transaction.transactionId = razorpay_payment_id;
      transaction.status = "completed";
      transaction.amount = courseFee;
      transaction.course = course._id;
      transaction.courseTitle = course.title;
      await transaction.save();
    } else {
      transaction = await Transaction.create({
        transactionId: razorpay_payment_id,
        orderId: razorpay_order_id,
        student: studentId,
        institute: course.institute?._id || course.institute,
        course: course._id,
        studentName: student.name || "Student",
        instituteName: course.institute?.name || "Partner Institute",
        courseTitle: course.title,
        purpose: `Course Enrollment: ${course.title}`,
        amount: courseFee,
        currency: "INR",
        paymentMethod: "Razorpay Checkout",
        paymentGateway: "Razorpay",
        status: "completed",
      });
    }

    // 6. Create verified Enrollment
    const enrollmentUniqueId = `ENR-${Date.now().toString().slice(-6)}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const enrollment = await Enrollment.create({
      enrollmentId: enrollmentUniqueId,
      student: studentId,
      institute: course.institute?._id || course.institute,
      course: course._id,
      transaction: transaction._id,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      amount: courseFee,
      currency: "INR",
      enrollmentStatus: "active",
      paymentStatus: "paid",
      enrollmentDate: new Date(),
      studentName: student.name || "",
      studentEmail: student.email || "",
      courseTitle: course.title,
      instituteName: course.institute?.name || "Partner Institute",
    });

    return res.status(201).json({
      success: true,
      message: "Payment verified successfully. You are now officially enrolled!",
      enrollment: {
        ...enrollment.toObject(),
        course,
        institute: course.institute,
      },
      transaction: {
        transactionId: transaction.transactionId,
        amount: transaction.amount,
        status: transaction.status,
      },
    });
  } catch (error) {
    console.error("Payment Verification Error:", error);
    // Duplicate enrollment key error safety
    if (error.code === 11000) {
      const existing = await Enrollment.findOne({
        student: req.user?.id || req.user?._id,
        course: req.body.courseId,
      });
      return res.status(200).json({
        success: true,
        message: "You are already enrolled in this course.",
        alreadyEnrolled: true,
        enrollment: existing,
      });
    }

    return res.status(500).json({
      message: "Payment verification failed due to internal error.",
      error: error.message,
    });
  }
};

/**
 * 3. Student's Enrolled Courses
 * GET /api/payments/my-enrollments
 * Protected: Student only
 */
const getMyEnrollments = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;

    const enrollments = await Enrollment.find({ student: studentId })
      .populate("course", "title description category fees duration level mode image")
      .populate("institute", "name location logo image contactPhone contactEmail")
      .populate("transaction", "transactionId orderId amount paymentMethod status createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: enrollments.length,
      enrollments,
    });
  } catch (error) {
    console.error("Fetch Enrollments Error:", error);
    return res.status(500).json({
      message: "Failed to fetch enrolled courses",
      error: error.message,
    });
  }
};

/**
 * 4. Student's Payment History
 * GET /api/payments/my-payments
 * Protected: Student only
 */
const getMyPayments = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;

    const payments = await Transaction.find({ student: studentId })
      .populate("course", "title category fees duration")
      .populate("institute", "name location")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Fetch Payments Error:", error);
    return res.status(500).json({
      message: "Failed to fetch payment history",
      error: error.message,
    });
  }
};

/**
 * 5. Check if Student is Enrolled in a Specific Course
 * GET /api/payments/check-enrollment/:courseId
 * Protected: Student only
 */
const checkCourseEnrollment = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ message: "Invalid course ID" });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      enrollmentStatus: "active",
    });

    return res.status(200).json({
      isEnrolled: Boolean(enrollment),
      enrollment: enrollment || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to check enrollment status",
      error: error.message,
    });
  }
};

module.exports = {
  createCoursePaymentOrder,
  verifyCoursePayment,
  getMyEnrollments,
  getMyPayments,
  checkCourseEnrollment,
  getInstituteEnrollments,
  getInstituteTransactions,
  generateTestSignature,
  generateTestSignatureEndpoint,
};

/**
 * 7. Institute's Enrolled Students
 * GET /api/payments/institute-enrollments
 * Protected: Institute only
 */
async function getInstituteEnrollments(req, res) {
  try {
    const instituteId = req.user?.id || req.user?._id;
    const enrollments = await Enrollment.find({ institute: instituteId })
      .populate("student", "name email phone qualification")
      .populate("course", "title category fees duration level mode")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: enrollments.length,
      enrollments,
    });
  } catch (error) {
    console.error("Fetch Institute Enrollments Error:", error);
    return res.status(500).json({
      message: "Failed to fetch enrolled students",
      error: error.message,
    });
  }
}

/**
 * 8. Institute's Payment Transactions & Revenue Summary
 * GET /api/payments/institute-transactions
 * Protected: Institute only
 */
async function getInstituteTransactions(req, res) {
  try {
    const instituteId = req.user?.id || req.user?._id;
    const transactions = await Transaction.find({ institute: instituteId })
      .populate("student", "name email phone")
      .populate("course", "title category fees duration")
      .sort({ createdAt: -1 });

    const totalRevenue = transactions
      .filter((t) => t.status === "completed")
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    return res.status(200).json({
      success: true,
      count: transactions.length,
      summary: {
        totalRevenue,
        completedCount: transactions.filter((t) => t.status === "completed").length,
        pendingCount: transactions.filter((t) => t.status === "pending").length,
        failedCount: transactions.filter((t) => t.status === "failed").length,
      },
      transactions,
    });
  } catch (error) {
    console.error("Fetch Institute Transactions Error:", error);
    return res.status(500).json({
      message: "Failed to fetch institute transactions",
      error: error.message,
    });
  }
}

/**
 * 6. Generate Cryptographic Test Signature Endpoint
 * POST /api/payments/test-signature
 * Protected: Student only (Development / Non-Production only)
 */
async function generateTestSignatureEndpoint(req, res) {
  try {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "Test signature generation is strictly forbidden in production.",
      });
    }

    const studentId = req.user?.id || req.user?._id;
    const { orderId, paymentId } = req.body;

    if (!orderId || !paymentId) {
      return res.status(400).json({
        success: false,
        message: "Both orderId and paymentId are required to generate test signature.",
      });
    }

    // Verify order belongs to a recorded transaction for this student
    const transaction = await Transaction.findOne({
      orderId,
      student: studentId,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "No matching pending transaction found for this order and student account.",
      });
    }

    const signature = generateTestSignature(orderId, paymentId);

    return res.status(200).json({
      success: true,
      signature,
      orderId,
      paymentId,
    });
  } catch (error) {
    console.error("Test Signature Endpoint Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate test signature",
      error: error.message,
    });
  }
}

