const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/authMiddleware");
const {
  createCoursePaymentOrder,
  verifyCoursePayment,
  getMyEnrollments,
  getMyPayments,
  checkCourseEnrollment,
  getInstituteEnrollments,
  getInstituteTransactions,
  generateTestSignatureEndpoint,
} = require("../controllers/paymentController");

// Student routes
const requireStudent = [verifyToken, requireRole("student")];
// Institute routes
const requireInstitute = [verifyToken, requireRole("institute")];

// 1. Create payment order for a course
router.post("/create-order", requireStudent, createCoursePaymentOrder);

// 2. Verify payment signature and confirm enrollment
router.post("/verify", requireStudent, verifyCoursePayment);

// 3. Generate test payment signature (Development only)
router.post("/test-signature", requireStudent, generateTestSignatureEndpoint);

// 4. List authenticated student's active enrollments
router.get("/my-enrollments", requireStudent, getMyEnrollments);

// 5. List authenticated student's payment history
router.get("/my-payments", requireStudent, getMyPayments);

// 6. Check if current student is enrolled in a specific course
router.get("/check-enrollment/:courseId", requireStudent, checkCourseEnrollment);

// 7. Institute-scoped enrollments & payment transactions
router.get("/institute-enrollments", requireInstitute, getInstituteEnrollments);
router.get("/institute-transactions", requireInstitute, getInstituteTransactions);

module.exports = router;

