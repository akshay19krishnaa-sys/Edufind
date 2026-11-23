import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useInstituteAuth } from "../context/InstituteAuthContext";
import "../styles/Institutes.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function formatFees(val) {
  if (val == null || val === "") return "Contact for fees";
  const num = Number(val);
  if (isNaN(num)) return String(val);
  if (num === 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { student, token: studentToken, isAuthenticated: isStudent } = useAuth();
  const { institute: instUser } = useInstituteAuth();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Application state
  const [hasApplied, setHasApplied] = useState(false);
  const [existingApp, setExistingApp] = useState(null);
  const [checkingApp, setCheckingApp] = useState(false);

  // Application modal
  const [modalOpen, setModalOpen] = useState(false);
  const [statement, setStatement] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");

  // Enrollment & Payment state
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrollmentData, setEnrollmentData] = useState(null);
  const [checkingEnrollment, setCheckingEnrollment] = useState(false);

  // Checkout modal state
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);

  // Fetch course details
  const fetchCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = {};
      if (studentToken) headers.Authorization = `Bearer ${studentToken}`;

      const res = await fetch(`${API_BASE}/api/courses/${id}`, { headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Failed to fetch course (${res.status})`);
      }
      setCourse(data.course);
    } catch (err) {
      setError(err.message || "Failed to load course details");
    } finally {
      setLoading(false);
    }
  }, [id, studentToken]);

  // Check application status if student
  const checkApplication = useCallback(async () => {
    if (!isStudent || !studentToken || !id) return;
    setCheckingApp(true);
    try {
      const res = await fetch(`${API_BASE}/api/applications/check-course/${id}`, {
        headers: {
          Authorization: `Bearer ${studentToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setHasApplied(Boolean(data.hasApplied));
        setExistingApp(data.application || null);
      }
    } catch {
      // Ignore background check failure
    } finally {
      setCheckingApp(false);
    }
  }, [id, isStudent, studentToken]);

  // Check enrollment status if student
  const checkEnrollmentStatus = useCallback(async () => {
    if (!isStudent || !studentToken || !id) return;
    setCheckingEnrollment(true);
    try {
      const res = await fetch(`${API_BASE}/api/payments/check-enrollment/${id}`, {
        headers: {
          Authorization: `Bearer ${studentToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setIsEnrolled(Boolean(data.isEnrolled));
        setEnrollmentData(data.enrollment || null);
      }
    } catch {
      // Ignore background check failure
    } finally {
      setCheckingEnrollment(false);
    }
  }, [id, isStudent, studentToken]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  useEffect(() => {
    checkApplication();
  }, [checkApplication]);

  useEffect(() => {
    checkEnrollmentStatus();
  }, [checkEnrollmentStatus]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!isStudent || !studentToken) {
      navigate("/login", { state: { returnUrl: `/courses/${id}` } });
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");

    try {
      const res = await fetch(`${API_BASE}/api/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({
          courseId: course._id,
          instituteId: course.institute?._id,
          statement: statement.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        setSubmitError(data.message || "You have already submitted an application to this course.");
        setHasApplied(true);
        if (data.application) setExistingApp(data.application);
        setTimeout(() => {
          setModalOpen(false);
        }, 2200);
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || `Application failed with status ${res.status}`);
      }

      setSubmitSuccess("Your application for this program has been submitted successfully!");
      setHasApplied(true);
      setExistingApp(data.application);
      setTimeout(() => {
        setModalOpen(false);
      }, 1800);
    } catch (err) {
      setSubmitError(err.message || "Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Payment & Enrollment Handlers ──
  const handleOpenCheckout = () => {
    if (!isStudent || !studentToken) {
      navigate("/login", { state: { returnUrl: `/courses/${id}` } });
      return;
    }
    setPaymentError("");
    setPaymentSuccess(null);
    setActiveOrder(null);
    setCheckoutModalOpen(true);
  };

  const handleVerifyBackend = async ({ orderId, paymentId, signature }) => {
    setProcessingPayment(true);
    setPaymentError("");

    try {
      const res = await fetch(`${API_BASE}/api/payments/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({
          courseId: course._id,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.success === false) {
        throw new Error(data.message || "Payment verification failed on the server.");
      }

      setIsEnrolled(true);
      setEnrollmentData(data.enrollment);
      setPaymentSuccess(data);
    } catch (err) {
      setPaymentError(err.message || "Payment verification failed.");
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleInitiatePayment = async () => {
    setProcessingPayment(true);
    setPaymentError("");

    try {
      // 1. Create Razorpay order from backend
      const res = await fetch(`${API_BASE}/api/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({
          courseId: course._id,
        }),
      });

      const orderData = await res.json().catch(() => ({}));

      if (!res.ok || !orderData.orderId) {
        throw new Error(orderData.message || "Failed to create payment order");
      }

      setActiveOrder(orderData);

      // 2. Load Razorpay Checkout SDK
      const isScriptLoaded = await loadRazorpayScript();

      // If Razorpay SDK loaded and not in simulated mode
      if (isScriptLoaded && window.Razorpay && !orderData.isTestMode) {
        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || "INR",
          name: "EduFind Admissions",
          description: `Enrollment: ${course.title}`,
          order_id: orderData.orderId,
          prefill: {
            name: student?.name || orderData.student?.name || "",
            email: student?.email || orderData.student?.email || "",
            contact: student?.phone || orderData.student?.phone || "",
          },
          theme: {
            color: "#2563eb",
          },
          handler: async function (response) {
            await handleVerifyBackend({
              orderId: response.razorpay_order_id || orderData.orderId,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
          },
          modal: {
            ondismiss: function () {
              setProcessingPayment(false);
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", function (response) {
          setPaymentError(response.error?.description || "Payment was rejected or cancelled.");
          setProcessingPayment(false);
        });
        rzp.open();
      } else {
        // Deterministic Test Mode Execution:
        // Automatically completes verification using the test signature
        setProcessingPayment(false);
      }
    } catch (err) {
      setPaymentError(err.message || "Unable to initiate payment checkout.");
      setProcessingPayment(false);
    }
  };

  const handleCompleteTestModePayment = async () => {
    if (!activeOrder) return;
    setProcessingPayment(true);
    setPaymentError("");

    try {
      const testPaymentId = `pay_test_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      // 1. Request cryptographic test signature computed by the backend HMAC-SHA256
      const sigRes = await fetch(`${API_BASE}/api/payments/test-signature`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({
          orderId: activeOrder.orderId,
          paymentId: testPaymentId,
        }),
      });

      const sigData = await sigRes.json().catch(() => ({}));
      if (!sigRes.ok || !sigData.signature) {
        throw new Error(sigData.message || "Failed to generate test payment signature from server.");
      }

      // 2. Submit payment verification payload with valid cryptographic signature
      await handleVerifyBackend({
        orderId: activeOrder.orderId,
        paymentId: testPaymentId,
        signature: sigData.signature,
      });
    } catch (err) {
      setPaymentError(err.message || "Test payment completion failed");
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <div className="inst-container" style={{ padding: "3rem 1rem", maxWidth: "56rem" }}>
          <div className="inst-skeleton-card" style={{ padding: "2rem" }}>
            <div className="inst-skeleton-line" style={{ height: "1.25rem", width: "30%", marginBottom: "1rem" }} />
            <div className="inst-skeleton-line" style={{ height: "2.5rem", width: "75%", marginBottom: "1.5rem" }} />
            <div className="inst-skeleton-img" style={{ height: "16rem", borderRadius: "10px", marginBottom: "1.5rem" }} />
            <div className="inst-skeleton-line" style={{ height: "1rem", width: "100%", marginBottom: "0.5rem" }} />
            <div className="inst-skeleton-line" style={{ height: "1rem", width: "90%", marginBottom: "0.5rem" }} />
            <div className="inst-skeleton-line" style={{ height: "1rem", width: "65%" }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="inst-page anim-fade-up">
        <div className="inst-container" style={{ padding: "4rem 1rem" }}>
          <div className="inst-error" role="alert">
            <p className="inst-error-title">Program Unavailable</p>
            <p className="inst-error-body">{error || "Course not found"}</p>
            <Link to="/courses" className="inst-retry-btn" style={{ display: "inline-block", textDecoration: "none" }}>
              ← Back to Courses
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const inst = course.institute || {};

  return (
    <div className="inst-page anim-fade-up">
      {/* Header Breadcrumb */}
      <div style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", padding: "1rem 0" }}>
        <div className="inst-container" style={{ display: "flex", gap: "0.5rem", fontSize: "0.85rem", color: "#64748b" }}>
          <Link to="/" style={{ color: "#2563eb", textDecoration: "none" }}>Home</Link>
          <span>/</span>
          <Link to="/courses" style={{ color: "#2563eb", textDecoration: "none" }}>Courses</Link>
          <span>/</span>
          <span style={{ color: "#0f172a", fontWeight: 600 }}>{course.title}</span>
        </div>
      </div>

      <div className="inst-container" style={{ padding: "2.5rem 1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2rem" }}>
          {/* Main Course Content */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            {/* Title & Badges */}
            <div style={{ background: "#ffffff", padding: "2rem", borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
              {course.image && (
                <div className="cdet-hero-img-wrap">
                  <img
                    src={course.image.startsWith("http") ? course.image : `${API_BASE}/${course.image.replace(/^\//, "")}`}
                    alt={course.title}
                    className="cdet-hero-img"
                    onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
                  />
                </div>
              )}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
                <span className="inst-course-pill" style={{ backgroundColor: "#e0f2fe", color: "#0369a1", fontWeight: 700 }}>
                  {course.category || "General"}
                </span>
                <span className="inst-course-pill" style={{ backgroundColor: "#f1f5f9", color: "#475569", fontWeight: 600 }}>
                  {course.level || "All Levels"}
                </span>
                <span className="inst-course-pill" style={{ backgroundColor: "#fef3c7", color: "#92400e", fontWeight: 600 }}>
                  {course.mode || "Offline"} Mode
                </span>
                {inst.isVerified && (
                  <span style={{ fontSize: "0.8rem", color: "#15803d", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.25rem", marginLeft: "auto" }}>
                    ✓ Verified Partner Institute
                  </span>
                )}
              </div>

              <h1 style={{ margin: "0 0 0.75rem 0", fontSize: "2rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.25 }}>
                {course.title}
              </h1>

              <p style={{ margin: "0 0 1.5rem 0", fontSize: "1.05rem", color: "#475569" }}>
                Offered by:{" "}
                {inst._id ? (
                  <Link to={`/institutes/${inst._id}`} style={{ color: "#2563eb", fontWeight: 700, textDecoration: "none" }}>
                    {inst.name}
                  </Link>
                ) : (
                  <strong>{inst.name || "Partner Institute"}</strong>
                )}
                {inst.location && ` • 📍 ${inst.location}`}
              </p>

              {/* Course Highlights Bar */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem", padding: "1.25rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>Estimated Tuition</span>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "1.25rem", fontWeight: 800, color: "#1e40af" }}>
                    {formatFees(course.fees)}
                  </p>
                </div>

                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>Program Duration</span>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                    {course.duration || "Flexible"}
                  </p>
                </div>

                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>Instruction Mode</span>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                    {course.mode || "Offline"}
                  </p>
                </div>

                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>Skill Level</span>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                    {course.level || "All Levels"}
                  </p>
                </div>
              </div>
            </div>

            {/* Course Description */}
            <div style={{ background: "#ffffff", padding: "2rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
              <h2 style={{ margin: "0 0 1rem 0", fontSize: "1.35rem", fontWeight: 700, color: "#0f172a" }}>
                Program Overview
              </h2>
              <div style={{ fontSize: "0.95rem", color: "#334155", lineHeight: 1.7, whiteSpace: "pre-line" }}>
                {course.description || "Detailed syllabus and course curriculum are provided upon admission application or contacting the host institute."}
              </div>
            </div>

            {/* Institute Overview Card */}
            <div style={{ background: "#ffffff", padding: "2rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
              <h2 style={{ margin: "0 0 1rem 0", fontSize: "1.35rem", fontWeight: 700, color: "#0f172a" }}>
                About the Host Institute
              </h2>
              <p style={{ margin: "0 0 1rem 0", fontSize: "0.95rem", color: "#334155", lineHeight: 1.6 }}>
                {inst.description || "Accredited partner institute registered on EduFind."}
              </p>
              <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", fontSize: "0.875rem", color: "#64748b" }}>
                {inst.location && <span>📍 <strong>Campus:</strong> {inst.location}</span>}
                {inst.contactEmail && <span>✉️ <strong>Email:</strong> {inst.contactEmail}</span>}
                {inst.contactPhone && <span>📞 <strong>Phone:</strong> {inst.contactPhone}</span>}
              </div>
              {inst._id && (
                <div style={{ marginTop: "1.25rem" }}>
                  <Link
                    to={`/institutes/${inst._id}`}
                    style={{ color: "#2563eb", fontWeight: 700, textDecoration: "none", fontSize: "0.9rem" }}
                  >
                    View Full Institute Profile &amp; Other Programs →
                  </Link>
                </div>
              )}
            </div>

            {/* Instant Enrollment & Payment Card (Phase 9) */}
            <div style={{ background: "#ffffff", border: "2px solid #2563eb", padding: "2rem", borderRadius: "12px", boxShadow: "0 10px 25px -5px rgba(37,99,235,0.12)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <span style={{ display: "inline-block", background: "#dbeafe", color: "#1e40af", padding: "0.25rem 0.75rem", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>
                    Verified Program Track
                  </span>
                  <h2 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 800, color: "#0f172a" }}>
                    Instant Enrollment &amp; Seat Booking
                  </h2>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, display: "block" }}>Program Tuition</span>
                  <span style={{ fontSize: "1.6rem", fontWeight: 900, color: "#1e40af" }}>
                    {formatFees(course.fees)}
                  </span>
                </div>
              </div>

              <p style={{ margin: "0 0 1.25rem 0", fontSize: "0.95rem", color: "#475569", lineHeight: 1.6 }}>
                Secure your official admission seat directly with {inst.name || "the institute"}. Includes verified curriculum, platform protection, and full learning track access.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem", marginBottom: "1.5rem", padding: "1rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "0.85rem", color: "#334155" }}>
                <div>✓ <strong>Instant Seat Confirmation:</strong> Immediate enrollment receipt</div>
                <div>✓ <strong>Official Registration:</strong> Direct institute admission</div>
                <div>✓ <strong>Secure Gateway:</strong> Razorpay 256-bit encrypted checkout</div>
              </div>

              {checkingEnrollment ? (
                <div style={{ textAlign: "center", padding: "1rem", color: "#64748b" }}>
                  <span>Checking your enrollment status...</span>
                </div>
              ) : isEnrolled ? (
                <div style={{ background: "#f0fdf4", border: "1.5px solid #86efac", padding: "1.25rem", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                      <span style={{ color: "#16a34a", fontSize: "1.25rem", fontWeight: 900 }}>✓</span>
                      <strong style={{ color: "#166534", fontSize: "1.05rem" }}>You Are Officially Enrolled in this Course</strong>
                    </div>
                    <div style={{ fontSize: "0.825rem", color: "#15803d" }}>
                      Ref: <strong>{enrollmentData?.enrollmentId || "ENR-CONFIRMED"}</strong> • Enrolled on {formatDate(enrollmentData?.enrollmentDate || enrollmentData?.createdAt)}
                    </div>
                  </div>
                  <Link
                    to="/student/dashboard"
                    state={{ section: "enrolled" }}
                    style={{ background: "#16a34a", color: "#ffffff", padding: "0.65rem 1.25rem", borderRadius: "6px", fontSize: "0.875rem", fontWeight: 700, textDecoration: "none", display: "inline-block" }}
                  >
                    View My Enrolled Courses →
                  </Link>
                </div>
              ) : isStudent ? (
                <button
                  type="button"
                  id="enroll-course-btn"
                  onClick={handleOpenCheckout}
                  style={{ width: "100%", background: "#2563eb", color: "#ffffff", border: "none", padding: "0.95rem 1.5rem", borderRadius: "8px", fontSize: "1.05rem", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 14px rgba(37,99,235,0.3)" }}
                >
                  Enroll Now &amp; Pay Tuition ({formatFees(course.fees)})
                </button>
              ) : instUser ? (
                <p style={{ margin: 0, fontSize: "0.9rem", color: "#64748b" }}>
                  Signed in as Institute Partner. Switch to a student account to enroll in courses.
                </p>
              ) : (
                <Link
                  to="/login"
                  state={{ returnUrl: `/courses/${id}` }}
                  style={{ display: "block", textAlign: "center", background: "#2563eb", color: "#ffffff", padding: "0.95rem 1.5rem", borderRadius: "8px", fontSize: "1.05rem", fontWeight: 700, textDecoration: "none", boxShadow: "0 4px 14px rgba(37,99,235,0.3)" }}
                >
                  Sign in as Student to Enroll ({formatFees(course.fees)})
                </Link>
              )}
            </div>

            {/* Admission Application Action Area */}
            <div style={{ background: "#eff6ff", border: "1.5px solid #bfdbfe", padding: "2rem", borderRadius: "12px", textAlign: "center" }}>
              <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.35rem", fontWeight: 800, color: "#1e3a8a" }}>
                Ready to Join This Program?
              </h2>
              <p style={{ margin: "0 0 1.5rem 0", fontSize: "0.95rem", color: "#1e40af", maxWidth: "34rem", marginLeft: "auto", marginRight: "auto" }}>
                Submit your official admission application directly to {inst.name || "the institute"}. Track admissions status from your student dashboard.
              </p>

              {checkingApp ? (
                <p style={{ color: "#1e40af" }}>Checking application status...</p>
              ) : hasApplied ? (
                <div style={{ background: "#ffffff", border: "1px solid #86efac", padding: "1.25rem", borderRadius: "8px", maxWidth: "28rem", margin: "0 auto", textAlign: "left" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: 700, color: "#15803d" }}>✓ Application Submitted</span>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", padding: "0.2rem 0.6rem", borderRadius: "4px", background: existingApp?.status === "accepted" ? "#dcfce7" : existingApp?.status === "rejected" ? "#fee2e2" : "#fef3c7", color: existingApp?.status === "accepted" ? "#166534" : existingApp?.status === "rejected" ? "#991b1b" : "#92400e" }}>
                      {existingApp?.status || "Pending"}
                    </span>
                  </div>
                  <p style={{ margin: "0 0 0.75rem", fontSize: "0.85rem", color: "#475569" }}>
                    Submitted on {formatDate(existingApp?.createdAt)}. You can monitor decisions and notifications on your student dashboard.
                  </p>
                  <Link
                    to="/student/dashboard"
                    style={{ display: "inline-block", background: "#2563eb", color: "#ffffff", padding: "0.5rem 1rem", borderRadius: "6px", fontSize: "0.85rem", fontWeight: 700, textDecoration: "none" }}
                  >
                    View My Applications Dashboard →
                  </Link>
                </div>
              ) : isStudent ? (
                <button
                  type="button"
                  id="apply-course-btn"
                  onClick={() => {
                    setStatement("");
                    setSubmitError("");
                    setSubmitSuccess("");
                    setModalOpen(true);
                  }}
                  style={{ background: "#2563eb", color: "#ffffff", border: "none", padding: "0.85rem 2rem", borderRadius: "8px", fontSize: "1rem", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 12px rgba(37,99,235,0.25)" }}
                >
                  Apply for this Course Now
                </button>
              ) : instUser ? (
                <p style={{ margin: 0, fontSize: "0.9rem", color: "#64748b" }}>
                  You are signed in to an Institute partner account. Admission applications are available for student accounts.
                </p>
              ) : (
                <Link
                  to="/login"
                  style={{ display: "inline-block", background: "#2563eb", color: "#ffffff", padding: "0.85rem 2rem", borderRadius: "8px", fontSize: "1rem", fontWeight: 700, textDecoration: "none", boxShadow: "0 4px 12px rgba(37,99,235,0.25)" }}
                >
                  Sign in as Student to Apply
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Application Modal */}
      {modalOpen && (
        <div className="id-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="apply-modal-title">
          <div className="id-modal" style={{ maxWidth: "32rem" }}>
            <div className="id-modal-header">
              <h2 id="apply-modal-title" className="id-modal-title">
                Apply for {course.title}
              </h2>
              <button
                type="button"
                className="id-modal-close"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleApply}>
              <div className="id-modal-body">
                {submitError && (
                  <div className="sd-alert-banner sd-alert-banner--error" style={{ marginBottom: "1rem" }}>
                    <span>⚠ {submitError}</span>
                  </div>
                )}
                {submitSuccess && (
                  <div className="sd-alert-banner sd-alert-banner--success" style={{ marginBottom: "1rem" }}>
                    <span>✓ {submitSuccess}</span>
                  </div>
                )}

                <p style={{ margin: "0 0 1rem", fontSize: "0.875rem", color: "#475569" }}>
                  Your profile information ({student?.name}, {student?.email}, {student?.phone}) will be shared directly with <strong>{inst.name}</strong> for admission evaluation.
                </p>

                <div className="id-form-field">
                  <label htmlFor="student-statement" style={{ fontSize: "0.85rem", fontWeight: 700, color: "#334155" }}>
                    Personal Statement / Note to Admissions (Optional)
                  </label>
                  <textarea
                    id="student-statement"
                    rows={4}
                    value={statement}
                    onChange={(e) => setStatement(e.target.value)}
                    placeholder="Briefly state your learning objectives, background, or reasons for choosing this course..."
                    disabled={submitting}
                    style={{ width: "100%", padding: "0.75rem", border: "1.5px solid #cbd5e1", borderRadius: "8px", fontSize: "0.9rem", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", padding: "1.25rem 1.75rem", borderTop: "1px solid #e2e8f0" }}>
                <button
                  type="button"
                  className="sd-btn-secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sd-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Submitting Application..." : "Confirm & Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Razorpay Course Payment & Enrollment Checkout Modal (Phase 9) */}
      {checkoutModalOpen && (
        <div className="id-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title">
          <div className="id-modal" style={{ maxWidth: "34rem" }}>
            <div className="id-modal-header" style={{ background: "#f8fafc" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "1.25rem" }}>💳</span>
                <h2 id="checkout-modal-title" className="id-modal-title">
                  {paymentSuccess ? "Enrollment Confirmed!" : "Course Enrollment & Tuition Checkout"}
                </h2>
              </div>
              <button
                type="button"
                className="id-modal-close"
                onClick={() => setCheckoutModalOpen(false)}
                disabled={processingPayment}
              >
                &times;
              </button>
            </div>

            <div className="id-modal-body" style={{ padding: "1.5rem" }}>
              {paymentSuccess ? (
                <div style={{ textAlign: "center", padding: "1rem 0" }}>
                  <div style={{ width: "64px", height: "64px", background: "#dcfce7", color: "#16a34a", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", margin: "0 auto 1.25rem" }}>
                    ✓
                  </div>
                  <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.35rem", fontWeight: 800, color: "#166534" }}>
                    Official Enrollment Confirmed!
                  </h3>
                  <p style={{ margin: "0 0 1.5rem 0", color: "#475569", fontSize: "0.95rem" }}>
                    Your tuition payment has been verified by the backend ledger. You are now officially enrolled in <strong>{course.title}</strong>.
                  </p>

                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1rem", textAlign: "left", marginBottom: "1.5rem", fontSize: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                      <span style={{ color: "#64748b" }}>Enrollment ID:</span>
                      <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{paymentSuccess.enrollment?.enrollmentId}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                      <span style={{ color: "#64748b" }}>Transaction Ref:</span>
                      <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{paymentSuccess.transaction?.transactionId}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                      <span style={{ color: "#64748b" }}>Amount Paid:</span>
                      <strong style={{ color: "#1e40af" }}>₹{Number(paymentSuccess.transaction?.amount || course.fees).toLocaleString("en-IN")}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Status:</span>
                      <span style={{ color: "#16a34a", fontWeight: 700 }}>Settled &amp; Active</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="sd-btn-primary"
                    style={{ width: "100%", padding: "0.85rem 1.5rem" }}
                    onClick={() => {
                      setCheckoutModalOpen(false);
                      navigate("/student/dashboard", { state: { section: "enrolled" } });
                    }}
                  >
                    View in My Enrolled Courses →
                  </button>
                </div>
              ) : (
                <div>
                  {paymentError && (
                    <div className="sd-alert-banner sd-alert-banner--error" style={{ marginBottom: "1rem" }}>
                      <span>⚠ {paymentError}</span>
                    </div>
                  )}

                  {/* Program Summary */}
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1rem", marginBottom: "1.25rem" }}>
                    <div style={{ fontSize: "0.75rem", textTransform: "uppercase", fontWeight: 700, color: "#64748b", marginBottom: "0.25rem" }}>
                      Target Program Track
                    </div>
                    <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", fontWeight: 800, color: "#0f172a" }}>
                      {course.title}
                    </h3>
                    <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                      Offered by <strong>{inst.name || "Partner Institute"}</strong> {inst.location && `• ${inst.location}`}
                    </div>
                  </div>

                  {/* Tuition Breakdown */}
                  <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", overflow: "hidden", marginBottom: "1.25rem" }}>
                    <div style={{ background: "#f1f5f9", padding: "0.6rem 1rem", fontWeight: 700, fontSize: "0.825rem", color: "#475569" }}>
                      Tuition &amp; Fees Breakdown
                    </div>
                    <div style={{ padding: "0.75rem 1rem", fontSize: "0.875rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                        <span style={{ color: "#475569" }}>Course Tuition Fee:</span>
                        <span style={{ fontWeight: 600 }}>{formatFees(course.fees)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                        <span style={{ color: "#475569" }}>Platform Processing:</span>
                        <span style={{ color: "#16a34a", fontWeight: 600 }}>₹0 (Complimentary)</span>
                      </div>
                      <div style={{ height: "1px", background: "#e2e8f0", margin: "0.5rem 0" }} />
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1rem", fontWeight: 800, color: "#1e40af" }}>
                        <span>Total Payable:</span>
                        <span>{formatFees(course.fees)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Student Details */}
                  <div style={{ fontSize: "0.825rem", color: "#475569", marginBottom: "1.25rem" }}>
                    <strong>Billing Student:</strong> {student?.name || "Student"} ({student?.email || "No email"} {student?.phone ? `• ${student.phone}` : ""})
                  </div>

                  {/* Gateway Notice */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "#eff6ff", border: "1px solid #bfdbfe", padding: "0.65rem 0.85rem", borderRadius: "6px", fontSize: "0.75rem", color: "#1e40af", marginBottom: "1.5rem" }}>
                    <span>🔒</span>
                    <span><strong>Razorpay Test Mode:</strong> Secure test gateway checkout. Simulated payment processing for verified sandbox enrollment.</span>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      type="button"
                      className="sd-btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => setCheckoutModalOpen(false)}
                      disabled={processingPayment}
                    >
                      Cancel
                    </button>

                    {activeOrder ? (
                      <button
                        type="button"
                        id="complete-test-pay-btn"
                        className="sd-btn-primary"
                        style={{ flex: 2, background: "#16a34a" }}
                        onClick={handleCompleteTestModePayment}
                        disabled={processingPayment}
                      >
                        {processingPayment ? "Verifying Signature..." : `Confirm Test Payment (${formatFees(course.fees)})`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        id="pay-razorpay-btn"
                        className="sd-btn-primary"
                        style={{ flex: 2 }}
                        onClick={handleInitiatePayment}
                        disabled={processingPayment}
                      >
                        {processingPayment ? "Connecting Gateway..." : `Pay with Razorpay (${formatFees(course.fees)})`}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

