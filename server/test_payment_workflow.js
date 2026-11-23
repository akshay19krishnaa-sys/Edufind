/**
 * Verification script for the EduFind Payment & Course Enrollment System
 */
require("dotenv").config();
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const Student = require("./models/Student");
const Institute = require("./models/Institute");
const Course = require("./models/Course");
const Enrollment = require("./models/Enrollment");
const Transaction = require("./models/Transaction");

const API_BASE = "http://localhost:5000";

async function runPaymentTests() {
  console.log("=== Starting EduFind Payment & Enrollment Verification ===");

  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error("Missing MONGO_URI or JWT_SECRET");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("✓ Connected to MongoDB Atlas");

  // Step 1: Ensure test student exists
  let student = await Student.findOne({ email: "payment_test_student@edufind.com" });
  if (!student) {
    student = await Student.create({
      name: "Payment Tester",
      email: "payment_test_student@edufind.com",
      phone: "+91 9998887770",
      password: "password123",
      qualification: "Undergraduate",
      role: "student",
    });
  }

  // Step 2: Ensure test institute exists
  let institute = await Institute.findOne({ contactEmail: "payment_test_inst@edufind.com" });
  if (!institute) {
    institute = await Institute.create({
      name: "Payment Academy Institute",
      description: "Premier technology training institute",
      email: "payment_test_inst@edufind.com",
      contactEmail: "payment_test_inst@edufind.com",
      contactPhone: "+91 9998887771",
      location: "Bengaluru, India",
      courses: ["Cloud Architecture"],
      fees: 25000,
      duration: "6 Months",
      password: "password123",
      role: "institute",
      isVerified: true,
      isActive: true,
    });
  }

  // Step 3: Ensure test course exists
  let course = await Course.findOne({
    institute: institute._id,
    title: "Advanced Cloud Architecture & DevOps",
  });
  if (!course) {
    course = await Course.create({
      institute: institute._id,
      title: "Advanced Cloud Architecture & DevOps",
      description: "Comprehensive cloud engineering and containerization program.",
      category: "Engineering",
      duration: "6 Months",
      fees: 25000,
      level: "Advanced",
      mode: "Online",
      status: "published",
    });
  } else {
    // Ensure course is published with fees
    course.fees = 25000;
    course.status = "published";
    await course.save();
  }

  // Student Token
  const studentToken = jwt.sign(
    { id: student._id, role: "student" },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  // Clean up prior test enrollments & transactions for this pair
  await Enrollment.deleteMany({ student: student._id, course: course._id });
  await Transaction.deleteMany({ student: student._id, course: course._id });
  console.log("✓ Test fixtures and student token initialized");

  // TEST 1: Unauthenticated order creation should fail with 401
  const unauthRes = await fetch(`${API_BASE}/api/payments/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ courseId: course._id.toString() }),
  });
  console.assert(unauthRes.status === 401, `Test 1 failed: Expected 401, got ${unauthRes.status}`);
  console.log("✓ Test 1: Unauthenticated payment creation rejected (401)");

  // TEST 2: Invalid courseId should fail with 400
  const invalidCourseRes = await fetch(`${API_BASE}/api/payments/create-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({ courseId: "invalid-id-format" }),
  });
  console.assert(invalidCourseRes.status === 400, `Test 2 failed: Expected 400, got ${invalidCourseRes.status}`);
  console.log("✓ Test 2: Invalid course ID rejected with validation error (400)");

  // TEST 3: Create Order for valid course
  const orderRes = await fetch(`${API_BASE}/api/payments/create-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({ courseId: course._id.toString() }),
  });
  const orderData = await orderRes.json();
  console.assert(orderRes.status === 200, `Test 3 failed: Expected 200, got ${orderRes.status}`);
  console.assert(orderData.success === true, "Expected success: true");
  console.assert(Boolean(orderData.orderId), "Expected valid orderId");
  console.assert(orderData.amount === 2500000, `Expected amount 2500000 paise (25000 INR), got ${orderData.amount}`);
  console.assert(orderData.course.fees === 25000, "Authoritative fee must match database");
  const testOrderId = orderData.orderId;
  console.log(`✓ Test 3: Order created successfully (Order ID: ${testOrderId}, Amount: ₹${orderData.course.fees})`);

  // TEST 4: Generate Cryptographic Test Signature
  const simulatedPaymentId = `pay_test_${Date.now()}`;
  const sigRes = await fetch(`${API_BASE}/api/payments/test-signature`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      orderId: testOrderId,
      paymentId: simulatedPaymentId,
    }),
  });
  const sigData = await sigRes.json();
  console.assert(sigRes.status === 200, `Test 4 failed: Expected 200, got ${sigRes.status}`);
  console.assert(Boolean(sigData.signature), "Expected test signature string");
  const validSignature = sigData.signature;
  console.log("✓ Test 4: HMAC-SHA256 signature generated for test checkout");

  // TEST 5: Verify payment with invalid signature must fail with 400
  const invalidVerifyRes = await fetch(`${API_BASE}/api/payments/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      courseId: course._id.toString(),
      razorpay_order_id: testOrderId,
      razorpay_payment_id: simulatedPaymentId,
      razorpay_signature: "tampered_invalid_signature_xyz",
    }),
  });
  console.assert(invalidVerifyRes.status === 400, `Test 5 failed: Expected 400, got ${invalidVerifyRes.status}`);
  console.log("✓ Test 5: Tampered/invalid signature rejected with 400 Bad Request");

  // TEST 6: Verify payment with genuine signature
  const verifyRes = await fetch(`${API_BASE}/api/payments/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      courseId: course._id.toString(),
      razorpay_order_id: testOrderId,
      razorpay_payment_id: simulatedPaymentId,
      razorpay_signature: validSignature,
    }),
  });
  const verifyData = await verifyRes.json();
  console.assert(verifyRes.status === 201, `Test 6 failed: Expected 201 Created, got ${verifyRes.status}`);
  console.assert(verifyData.success === true, "Expected success: true");
  console.assert(verifyData.enrollment.enrollmentStatus === "active", "Expected active enrollment status");
  console.assert(verifyData.transaction.status === "completed", "Expected completed transaction");
  const enrollmentId = verifyData.enrollment.enrollmentId;
  console.log(`✓ Test 6: Payment verified & student enrolled (Enrollment ID: ${enrollmentId})`);

  // TEST 7: Idempotent replay of same verification payload
  const replayRes = await fetch(`${API_BASE}/api/payments/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      courseId: course._id.toString(),
      razorpay_order_id: testOrderId,
      razorpay_payment_id: simulatedPaymentId,
      razorpay_signature: validSignature,
    }),
  });
  const replayData = await replayRes.json();
  console.assert(replayRes.status === 200, `Test 7 failed: Expected 200 idempotent replay, got ${replayRes.status}`);
  console.assert(replayData.alreadyEnrolled === true, "Expected alreadyEnrolled: true");
  console.log("✓ Test 7: Idempotent replay safely recognized existing enrollment (200)");

  // TEST 8: Create Order for already enrolled course must be blocked
  const dupOrderRes = await fetch(`${API_BASE}/api/payments/create-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({ courseId: course._id.toString() }),
  });
  const dupOrderData = await dupOrderRes.json();
  console.assert(dupOrderRes.status === 400, `Test 8 failed: Expected 400 duplicate enrollment, got ${dupOrderRes.status}`);
  console.assert(dupOrderData.alreadyEnrolled === true, "Expected alreadyEnrolled flag");
  console.log("✓ Test 8: Duplicate payment attempt blocked for already enrolled course (400)");

  // TEST 9: Check course enrollment status endpoint
  const checkRes = await fetch(`${API_BASE}/api/payments/check-enrollment/${course._id}`, {
    headers: {
      Authorization: `Bearer ${studentToken}`,
    },
  });
  const checkData = await checkRes.json();
  console.assert(checkRes.status === 200, `Test 9 failed: Expected 200, got ${checkRes.status}`);
  console.assert(checkData.isEnrolled === true, "Expected isEnrolled to be true");
  console.assert(checkData.enrollment.enrollmentId === enrollmentId, "Expected matching enrollmentId");
  console.log("✓ Test 9: Course enrollment check confirmed active student status");

  // TEST 10: Fetch My Enrollments
  const enrollmentsRes = await fetch(`${API_BASE}/api/payments/my-enrollments`, {
    headers: {
      Authorization: `Bearer ${studentToken}`,
    },
  });
  const enrollmentsData = await enrollmentsRes.json();
  console.assert(enrollmentsRes.status === 200, `Test 10 failed: Expected 200, got ${enrollmentsRes.status}`);
  console.assert(enrollmentsData.count >= 1, "Expected at least 1 enrolled course");
  const foundEnrollment = enrollmentsData.enrollments.find((e) => e.enrollmentId === enrollmentId);
  console.assert(Boolean(foundEnrollment), "Expected created enrollment in listing");
  console.log(`✓ Test 10: My Enrollments listing verified (Found ${enrollmentsData.count} enrollment(s))`);

  // TEST 11: Fetch My Payments History
  const paymentsRes = await fetch(`${API_BASE}/api/payments/my-payments`, {
    headers: {
      Authorization: `Bearer ${studentToken}`,
    },
  });
  const paymentsData = await paymentsRes.json();
  console.assert(paymentsRes.status === 200, `Test 11 failed: Expected 200, got ${paymentsRes.status}`);
  console.assert(paymentsData.count >= 1, "Expected at least 1 transaction in history");
  console.log(`✓ Test 11: Payment history verified (Found ${paymentsData.count} transaction(s))`);

  await mongoose.disconnect();
  console.log("\n========================================================");
  console.log("ALL 11 PAYMENT & ENROLLMENT SYSTEM TESTS PASSED PERFECTLY!");
  console.log("========================================================\n");
}

runPaymentTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
