import { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";
import { useInstituteAuth } from "../context/InstituteAuthContext";
import {
  addToCompare,
  removeFromCompare,
  isInCompare,
} from "../utils/compareStorage";
import "../styles/Institutes.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

/* ── Inline SVG icons ── */
const Icon = {
  back: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10 13L5 8l5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  location: (
    <svg width="15" height="15" viewBox="0 0 13 13" fill="none" aria-hidden="true">
      <path d="M6.5 1C4.567 1 3 2.567 3 4.5c0 2.625 3.5 7.5 3.5 7.5S10 7.125 10 4.5C10 2.567 8.433 1 6.5 1z" stroke="currentColor" strokeWidth="1.4"/>
      <circle cx="6.5" cy="4.5" r="1.25" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  ),
  verified: (
    <svg width="13" height="13" viewBox="0 0 11 11" fill="none" aria-hidden="true">
      <path d="M2 5.5l2.5 2.5L9 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  fees: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M8 5v6M6 6.5h3a1.5 1.5 0 010 3H6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  ),
  duration: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M8 4.5V8l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  email: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3.5" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M2 5l6 4 6-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  ),
  phone: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10 13c-4.4 0-8-3.6-8-8 0-.5.4-.9.9-1.3l1.2-.8c.4-.3.9-.1 1.1.3l.8 1.8c.2.4 0 .9-.4 1.1l-.6.4c.5 1.3 1.5 2.3 2.8 2.8l.4-.6c.3-.4.8-.6 1.1-.4l1.8.8c.4.2.6.7.3 1.1l-.8 1.2c-.4.5-.8.9-1.3.9-.1-.3-.3-.3-.3-.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    </svg>
  ),
  info: (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M10 9v5M10 6.5v.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  ),
  error: (
    <svg width="24" height="24" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="9" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M11 7v5M11 14.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  paperAirplane: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M14.5 1.5l-6 13-2.5-5.5L1.5 7.5l13-6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M6 9l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  checkCircle: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5.5 8l2 2 3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

/* ── Format fees ── */
function formatFees(fees) {
  if (fees == null || fees === "") return "Contact for fees";
  const num = Number(fees);
  if (isNaN(num)) return String(fees);
  if (num === 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

/* ── Initials ── */
function nameInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(dateString) {
  if (!dateString) return "";
  const d = new Date(dateString);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* ── Star rating display helper ── */
function StarRating({ rating = 0, max = 5, size = 16 }) {
  return (
    <div style={{ display: "inline-flex", gap: "2px", color: "#f59e0b" }} aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={i < Math.round(rating) ? "#f59e0b" : "none"}
          stroke="#f59e0b"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
}

/* ── Interactive star picker helper ── */
function StarPicker({ rating, onChange, disabled }) {
  const [hoverRating, setHoverRating] = useState(0);

  return (
    <div className="idet-star-picker" role="radiogroup" aria-label="Rating from 1 to 5 stars">
      {[1, 2, 3, 4, 5].map((val) => {
        const active = (hoverRating || rating) >= val;
        return (
          <button
            key={val}
            type="button"
            className={`idet-star-picker-btn ${active ? "idet-star-picker-btn--active" : ""}`}
            onMouseEnter={() => !disabled && setHoverRating(val)}
            onMouseLeave={() => !disabled && setHoverRating(0)}
            onClick={() => !disabled && onChange(val)}
            disabled={disabled}
            aria-label={`${val} star${val > 1 ? "s" : ""}`}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill={active ? "#f59e0b" : "none"}
              stroke={active ? "#f59e0b" : "#cbd5e1"}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

function InstituteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { isAuthenticated: isStudentAuth, student, token: studentToken } = useAuth();
  const { isAuthenticated: isInstituteAuth } = useInstituteAuth();

  const [institute, setInstitute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [is404, setIs404] = useState(false);

  // Published courses from Course model
  const [instituteCourses, setInstituteCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);

  // Application state
  const [appliedInfo, setAppliedInfo] = useState(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    course: "",
    statement: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState("");

  // Comparison state
  const [isCompared, setIsCompared] = useState(() => isInCompare(id));

  // Favorites state
  const { isFavorite, toggleFavorite, actionPendingId } = useFavorites();
  const isFav = isFavorite(id);

  // Reviews & Ratings state
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [userReview, setUserReview] = useState(null);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: "",
    comment: "",
  });
  const [savingReview, setSavingReview] = useState(false);
  const [reviewFormError, setReviewFormError] = useState("");
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState("");

  useEffect(() => {
    setIsCompared(isInCompare(id));
    const handleSync = () => setIsCompared(isInCompare(id));
    window.addEventListener("edufind:compare-updated", handleSync);
    return () => window.removeEventListener("edufind:compare-updated", handleSync);
  }, [id]);

  const handleToggleCompare = () => {
    if (isCompared) {
      removeFromCompare(id);
    } else {
      const res = addToCompare(id);
      if (!res.success) {
        alert(res.message);
      }
    }
  };

  const fetchDetail = useCallback(async () => {
    if (!id) {
      setError("No institute ID provided");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setIs404(false);

    try {
      const res = await fetch(`${API_BASE}/api/institutes/${id}`);
      const data = await res.json().catch(() => ({}));

      if (res.status === 404) {
        setIs404(true);
        setError(data.message || "Institute not found");
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || `Server responded with ${res.status}`);
      }

      if (!data.institute) {
        throw new Error("Invalid response format from server");
      }

      setInstitute(data.institute);
    } catch (err) {
      setError(err.message || "Failed to load institute details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  // Fetch published courses belonging to this institute
  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    async function fetchInstituteCourses() {
      setLoadingCourses(true);
      try {
        const res = await fetch(`${API_BASE}/api/courses?instituteId=${id}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setInstituteCourses(data.courses || []);
          }
        }
      } catch (err) {
        console.error("Failed to fetch published courses for institute:", err);
      } finally {
        if (isMounted) setLoadingCourses(false);
      }
    }

    fetchInstituteCourses();
    return () => {
      isMounted = false;
    };
  }, [id]);

  // Check if current student has already applied to this institute
  useEffect(() => {
    if (!id || !studentToken || !isStudentAuth) {
      setAppliedInfo(null);
      return;
    }

    let isMounted = true;
    async function checkStatus() {
      try {
        const res = await fetch(`${API_BASE}/api/applications/check/${id}`, {
          headers: {
            Authorization: `Bearer ${studentToken}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.hasApplied) {
            setAppliedInfo(data.application);
          }
        }
      } catch (err) {
        console.error("Failed to check application status:", err);
      }
    }

    checkStatus();
    return () => {
      isMounted = false;
    };
  }, [id, studentToken, isStudentAuth]);

  const handleOpenApplyModal = () => {
    if (isInstituteAuth) {
      alert("You are currently signed in with an institute account. Please sign in as a student to apply for admission.");
      return;
    }

    if (!isStudentAuth) {
      // Direct guest user to student login
      navigate("/login", { state: { returnUrl: `/institutes/${id}` } });
      return;
    }

    // Default course to institute's first course or general
    const defaultCourse =
      instituteCourses.length > 0
        ? instituteCourses[0].title
        : Array.isArray(institute?.courses) && institute.courses.length > 0
        ? institute.courses[0]
        : "General Admission";

    setApplyForm({
      course: defaultCourse,
      statement: "",
    });
    setApplyError("");
    setApplySuccess("");
    setShowApplyModal(true);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!isStudentAuth || !studentToken) {
      setApplyError("You must be logged in as a student to apply.");
      return;
    }

    setSubmitting(true);
    setApplyError("");
    setApplySuccess("");

    try {
      const matchedCourse = instituteCourses.find((c) => c.title === applyForm.course);

      const res = await fetch(`${API_BASE}/api/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({
          instituteId: id,
          courseId: matchedCourse ? matchedCourse._id : undefined,
          course: applyForm.course,
          statement: applyForm.statement,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        // Already applied
        setAppliedInfo(data.application || { status: "pending", course: applyForm.course });
        setApplyError("You have already applied to this institute.");
        setTimeout(() => setShowApplyModal(false), 2000);
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || "Failed to submit admission application");
      }

      setAppliedInfo(data.application);
      setApplySuccess("Application submitted successfully! The institute will review your submission.");
      setTimeout(() => {
        setShowApplyModal(false);
      }, 1500);
    } catch (err) {
      setApplyError(err.message || "Unable to submit application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Reviews & Ratings Data & Handlers ── */
  const fetchReviews = useCallback(async () => {
    if (!id) return;
    setLoadingReviews(true);
    try {
      const headers = {};
      if (studentToken && isStudentAuth) {
        headers.Authorization = `Bearer ${studentToken}`;
      }
      const res = await fetch(`${API_BASE}/api/reviews/institute/${id}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        if (data.summary) {
          setRatingSummary(data.summary);
        }
        if (data.userReview) {
          setUserReview(data.userReview);
        } else {
          setUserReview(null);
        }
      }
    } catch (err) {
      console.error("Failed to load reviews:", err);
    } finally {
      setLoadingReviews(false);
    }
  }, [id, studentToken, isStudentAuth]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleOpenCreateReview = () => {
    if (isInstituteAuth) {
      alert("Institutes cannot submit reviews. Please sign in with a student account.");
      return;
    }
    if (!isStudentAuth) {
      navigate("/login", { state: { returnUrl: `/institutes/${id}#reviews-section` } });
      return;
    }
    setEditingReviewId(null);
    setReviewForm({ rating: 5, title: "", comment: "" });
    setReviewFormError("");
    setReviewSuccessMsg("");
    setShowReviewForm(true);
  };

  const handleOpenEditReview = (rev) => {
    setEditingReviewId(rev._id);
    setReviewForm({
      rating: rev.rating || 5,
      title: rev.title || "",
      comment: rev.comment || "",
    });
    setReviewFormError("");
    setReviewSuccessMsg("");
    setShowReviewForm(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isStudentAuth || !studentToken) {
      setReviewFormError("You must be logged in as a student to submit a review.");
      return;
    }

    if (!reviewForm.rating || reviewForm.rating < 1 || reviewForm.rating > 5) {
      setReviewFormError("Please select a valid rating between 1 and 5 stars.");
      return;
    }

    if (!reviewForm.comment || reviewForm.comment.trim().length < 5) {
      setReviewFormError("Review comment must be at least 5 characters long.");
      return;
    }

    setSavingReview(true);
    setReviewFormError("");
    setReviewSuccessMsg("");

    try {
      const url = editingReviewId
        ? `${API_BASE}/api/reviews/${editingReviewId}`
        : `${API_BASE}/api/reviews/institute/${id}`;
      const method = editingReviewId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({
          rating: Number(reviewForm.rating),
          title: reviewForm.title.trim(),
          comment: reviewForm.comment.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || "Failed to save review.");
      }

      setReviewSuccessMsg(editingReviewId ? "Review updated successfully!" : "Review posted successfully!");
      setTimeout(() => {
        setShowReviewForm(false);
        setEditingReviewId(null);
        setReviewSuccessMsg("");
      }, 1200);

      fetchReviews();
    } catch (err) {
      setReviewFormError(err.message || "An unexpected error occurred while saving review.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to delete your review? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/reviews/${reviewId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${studentToken}`,
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Failed to delete review.");
        return;
      }

      fetchReviews();
    } catch (err) {
      alert(err.message || "Failed to delete review.");
    }
  };

  const handleReportReview = async (rev) => {
    const reason = window.prompt(
      "Why are you reporting this review? (e.g. Inappropriate language, spam, false information):"
    );
    if (!reason || !reason.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(studentToken ? { Authorization: `Bearer ${studentToken}` } : {}),
        },
        body: JSON.stringify({
          targetType: "review",
          targetId: rev._id,
          targetTitle: rev.title || `Review by ${rev.studentName || "Student"}`,
          reportedContent: rev.comment,
          reason: reason.trim(),
          details: `Reported from Institute Detail page for ${name}`,
          reporterName: student?.name || "Student",
          reporterEmail: student?.email || "",
        }),
      });

      if (res.ok) {
        alert("Thank you. This review has been submitted for moderation review.");
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Failed to submit report.");
      }
    } catch (err) {
      alert("Failed to submit report. Please try again.");
    }
  };

  /* ── Loading state ── */
  if (loading) {
    return (
      <div className="idet-page">
        <div className="idet-container">
          <Link to="/institutes" className="idet-back">
            {Icon.back} Back to Institutes
          </Link>
          <div style={{ marginTop: "1.5rem" }}>
            <div className="inst-skeleton-card" style={{ marginBottom: "1.5rem" }}>
              <div className="inst-skeleton-img" style={{ height: "18rem" }} />
              <div className="inst-skeleton-body" style={{ padding: "2rem" }}>
                <div className="inst-skeleton-line" style={{ height: "2rem", width: "50%", marginBottom: "0.75rem" }} />
                <div className="inst-skeleton-line" style={{ height: "1rem", width: "30%", marginBottom: "1.25rem" }} />
                <div className="inst-skeleton-line" style={{ height: "1rem", width: "100%", marginBottom: "0.5rem" }} />
                <div className="inst-skeleton-line" style={{ height: "1rem", width: "85%" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Error / Not found state ── */
  if (error || !institute) {
    return (
      <div className="idet-page anim-fade-up">
        <div className="idet-container">
          <Link to="/institutes" className="idet-back">
            {Icon.back} Back to Institutes
          </Link>
          <div className="idet-error" role="alert">
            <div className="inst-error-icon">{Icon.error}</div>
            <h1 className="inst-error-title">
              {is404 ? "Institute Not Found" : "Unable to Load Institute"}
            </h1>
            <p className="inst-error-body">
              {is404
                ? "The institute you are looking for does not exist or may have been removed."
                : error}
            </p>
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
              <button type="button" className="inst-retry-btn" onClick={fetchDetail}>
                Try Again
              </button>
              <Link to="/institutes" className="inst-view-btn">
                Browse All Institutes
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const {
    name,
    description,
    location,
    courses = [],
    fees,
    duration,
    contactEmail,
    contactPhone,
    image,
    logo,
    coverImage,
    isVerified,
  } = institute;

  const feesLabel = formatFees(fees);
  const initials  = nameInitials(name);

  const resolveImg = (img) => {
    if (!img) return null;
    if (img.startsWith("http://") || img.startsWith("https://")) return img;
    return `${API_BASE}/${img.replace(/^\//, "")}`;
  };

  const coverSrc = resolveImg(coverImage || image);
  const logoSrc  = resolveImg(logo || (!coverImage ? image : null));

  return (
    <div className="idet-page anim-fade-up">
      <div className="idet-container">
        {/* Navigation Breadcrumb */}
        <Link to="/institutes" className="idet-back" id="back-to-institutes-link">
          {Icon.back} Back to Institutes
        </Link>

        {/* Hero image or banner */}
        <div className="idet-hero-img-wrap">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={`${name} Banner`}
              className="idet-hero-img"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const placeholder = e.currentTarget.parentElement?.querySelector(".idet-hero-placeholder");
                if (placeholder) placeholder.style.display = "flex";
              }}
            />
          ) : null}

          <div
            className="idet-hero-placeholder"
            style={{ display: coverSrc ? "none" : "flex" }}
            aria-hidden="true"
          >
            {initials}
          </div>

          {isVerified && (
            <span className="idet-verified-overlay">
              {Icon.verified} Verified
            </span>
          )}
        </div>

        {/* Main profile card */}
        <article className="idet-card">
          {/* Header */}
          <div className="idet-card-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.25rem" }}>
            <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
              {logoSrc && (
                <div className="idet-logo-badge">
                  <img
                    src={logoSrc}
                    alt={`${name} Logo`}
                    onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
                  />
                </div>
              )}
              <div>
                <h1 className="idet-name">{name}</h1>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
                  {location && (
                    <span className="idet-location">
                      {Icon.location} {location}
                    </span>
                  )}
                  {ratingSummary.totalReviews > 0 ? (
                  <a
                    href="#reviews-section"
                    className="idet-card-rating"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      textDecoration: "none",
                      cursor: "pointer",
                    }}
                  >
                    <StarRating rating={ratingSummary.averageRating} size={15} />
                    <strong style={{ color: "#92400e" }}>{ratingSummary.averageRating.toFixed(1)}</strong>
                    <span style={{ color: "#64748b", fontWeight: 500, fontSize: "0.82rem" }}>
                      ({ratingSummary.totalReviews} {ratingSummary.totalReviews === 1 ? "review" : "reviews"})
                    </span>
                  </a>
                ) : (
                  <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
                    ★ No reviews yet
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
              {/* Favorite Button */}
              <button
                type="button"
                id="institute-favorite-btn"
                className={`idet-fav-btn ${isFav ? "idet-fav-btn--active" : ""}`}
                onClick={() => toggleFavorite(institute)}
                disabled={actionPendingId === id}
                title={isFav ? "Remove from Favorites" : "Save to Favorites"}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill={isFav ? "#e11d48" : "none"}
                  stroke={isFav ? "#e11d48" : "currentColor"}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                {isFav ? "Saved in Favorites" : "Save to Favorites"}
              </button>

              <button
                type="button"
                className="inst-clear-btn"
                style={{
                  padding: "0.6rem 1rem",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  border: isCompared ? "1.5px solid #086d7d" : "1.5px solid #cbd5e1",
                  backgroundColor: isCompared ? "#e0f2fe" : "#ffffff",
                  color: isCompared ? "#086d7d" : "#475569",
                  borderRadius: "0.5rem",
                  cursor: "pointer",
                }}
                onClick={handleToggleCompare}
                title={isCompared ? "Remove from comparison" : "Add to comparison list"}
              >
                {isCompared ? "✓ In Comparison" : "+ Add to Compare"}
              </button>

              {isCompared && (
                <Link
                  to="/compare"
                  style={{
                    padding: "0.6rem 1rem",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    backgroundColor: "#086d7d",
                    color: "#ffffff",
                    borderRadius: "0.5rem",
                    textDecoration: "none",
                  }}
                >
                  View Comparison →
                </Link>
              )}
            </div>
          </div>

          {/* Quick info row */}
          <div className="idet-info-grid">
            <div className="idet-info-item">
              <p className="idet-info-label">Estimated Fees</p>
              <p className="idet-info-value">{feesLabel}</p>
            </div>
            <div className="idet-info-item">
              <p className="idet-info-label">Program Duration</p>
              <p className="idet-info-value">{duration || "Flexible"}</p>
            </div>
            <div className="idet-info-item">
              <p className="idet-info-label">Verification</p>
              <p className="idet-info-value">
                {isVerified ? "Verified Partner" : "Pending Verification"}
              </p>
            </div>
            <div className="idet-info-item">
              <p className="idet-info-label">Courses Offered</p>
              <p className="idet-info-value">
                {courses.length} {courses.length === 1 ? "Program" : "Programs"}
              </p>
            </div>
          </div>

          {/* ── Admission & Application Section ── */}
          {appliedInfo ? (
            <div className={`idet-applied-card idet-applied-card--${appliedInfo.status}`}>
              <div className="idet-applied-header">
                <h3 className="idet-applied-heading">
                  {Icon.checkCircle} Application Submitted
                </h3>
                <span className={`idet-applied-badge idet-applied-badge--${appliedInfo.status}`}>
                  {appliedInfo.status === "pending" && "Pending Review"}
                  {appliedInfo.status === "accepted" && "Accepted"}
                  {appliedInfo.status === "rejected" && "Not Accepted"}
                </span>
              </div>
              <div className="idet-applied-details">
                <span className="idet-applied-meta">
                  Program: <strong>{appliedInfo.course || "General Admission"}</strong>
                </span>
                <span className="idet-applied-meta">
                  Submitted: <strong>{formatDate(appliedInfo.createdAt)}</strong>
                </span>
                {appliedInfo.decisionDate && (
                  <span className="idet-applied-meta">
                    Decision Date: <strong>{formatDate(appliedInfo.decisionDate)}</strong>
                  </span>
                )}
              </div>
              {appliedInfo.decisionNotes && (
                <div className="idet-applied-decision">
                  <strong>Institute Note:</strong> {appliedInfo.decisionNotes}
                </div>
              )}
            </div>
          ) : (
            <div className="idet-admission-card">
              <div className="idet-admission-info">
                <span className="idet-admission-badge">Open Admissions</span>
                <h2 className="idet-admission-title">Interested in studying here?</h2>
                <p className="idet-admission-desc">
                  Submit an online admission application directly to {name}. The admissions team will review your qualifications and reach out.
                </p>
              </div>
              <div className="idet-admission-action">
                <button
                  type="button"
                  id="apply-admission-btn"
                  className="idet-apply-btn"
                  onClick={handleOpenApplyModal}
                >
                  {Icon.paperAirplane} Apply for Admission
                </button>
              </div>
            </div>
          )}

          {/* Body */}
          <div className="idet-body">
            {/* Unverified note if applicable */}
            {!isVerified && (
              <div className="idet-unverified-notice" role="note">
                {Icon.info}
                <div>
                  <strong>Profile Pending Verification:</strong> This institute is newly
                  registered. Information and courses are self-reported by the institute.
                </div>
              </div>
            )}

            {/* About */}
            <section aria-labelledby="idet-about-title">
              <h2 id="idet-about-title" className="idet-section-title">
                About the Institute
              </h2>
              <p className="idet-description">
                {description || "No description provided by the institute."}
              </p>
            </section>

            {/* Courses & Programs */}
            {(instituteCourses.length > 0 || (Array.isArray(courses) && courses.length > 0)) && (
              <section aria-labelledby="idet-courses-title">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <h2 id="idet-courses-title" className="idet-section-title" style={{ margin: 0 }}>
                    Courses &amp; Programs
                  </h2>
                  <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                    {instituteCourses.length > 0
                      ? `${instituteCourses.length} published ${instituteCourses.length === 1 ? "program" : "programs"}`
                      : `${courses.length} offered ${courses.length === 1 ? "program" : "programs"}`}
                  </span>
                </div>

                {instituteCourses.length > 0 ? (
                  <div className="idet-rich-courses-grid">
                    {instituteCourses.map((c) => (
                      <div key={c._id} className="idet-rich-course-card">
                        {c.image && (
                          <div style={{ width: "100%", height: "130px", borderRadius: "8px", overflow: "hidden", marginBottom: "0.75rem" }}>
                            <img
                              src={resolveImg(c.image)}
                              alt={c.title}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
                            />
                          </div>
                        )}
                        <div className="idet-rich-course-header">
                          <span className="idet-rich-course-category">{c.category || "General"}</span>
                          <span className="idet-rich-course-mode">{c.mode || "Offline"}</span>
                        </div>
                        <h3 className="idet-rich-course-title">{c.title}</h3>
                        {c.description && (
                          <p className="idet-rich-course-desc">{c.description}</p>
                        )}
                        <div className="idet-rich-course-meta">
                          <span>
                            <strong>Fees:</strong> {formatFees(c.fees)}
                          </span>
                          <span>
                            <strong>Duration:</strong> {c.duration || "Flexible"}
                          </span>
                          <span>
                            <strong>Level:</strong> {c.level || "All Levels"}
                          </span>
                        </div>
                        <div className="idet-rich-course-footer">
                          <Link
                            to={`/courses/${c._id}`}
                            className="idet-rich-course-link"
                          >
                            View Course Details &amp; Apply &rarr;
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="idet-courses-grid">
                    {courses.map((course, idx) => (
                      <span key={`${course}-${idx}`} className="idet-course-pill">
                        {course}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Contact Information */}
            {(contactEmail || contactPhone) && (
              <section aria-labelledby="idet-contact-title">
                <h2 id="idet-contact-title" className="idet-section-title">
                  Contact Information
                </h2>
                <div className="idet-contact-row">
                  {contactEmail && (
                    <div className="idet-contact-item">
                      {Icon.email}
                      <a href={`mailto:${contactEmail}`} aria-label={`Email ${name}`}>
                        {contactEmail}
                      </a>
                    </div>
                  )}
                  {contactPhone && (
                    <div className="idet-contact-item">
                      {Icon.phone}
                      <a href={`tel:${contactPhone}`} aria-label={`Call ${name}`}>
                        {contactPhone}
                      </a>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ── Reviews & Ratings Section ── */}
            <section id="reviews-section" className="idet-reviews-section" aria-labelledby="idet-reviews-heading">
              <div className="idet-reviews-head">
                <div>
                  <h2 id="idet-reviews-heading" className="idet-section-title" style={{ margin: 0 }}>
                    Student Reviews &amp; Ratings
                  </h2>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "0.88rem", color: "var(--color-text-muted)" }}>
                    Authentic feedback and ratings from enrolled and prospective students
                  </p>
                </div>

                {/* If user hasn't reviewed yet, show write review button */}
                {!userReview && !showReviewForm && (
                  <button
                    type="button"
                    className="idet-apply-btn"
                    style={{ padding: "0.55rem 1rem", fontSize: "0.85rem" }}
                    onClick={handleOpenCreateReview}
                  >
                    ★ Write a Review
                  </button>
                )}
              </div>

              {/* Summary Card with Score & Star Distribution */}
              <div className="idet-rating-summary-card">
                <div className="idet-rating-big-score">
                  <span className="idet-big-score-val">{ratingSummary.averageRating.toFixed(1)}</span>
                  <StarRating rating={ratingSummary.averageRating} size={20} />
                  <span className="idet-big-score-count">
                    {ratingSummary.totalReviews} {ratingSummary.totalReviews === 1 ? "student rating" : "student ratings"}
                  </span>
                </div>

                <div className="idet-distribution-bars">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingSummary.distribution?.[star] || 0;
                    const percent =
                      ratingSummary.totalReviews > 0
                        ? Math.round((count / ratingSummary.totalReviews) * 100)
                        : 0;
                    return (
                      <div key={star} className="idet-dist-row">
                        <span className="idet-dist-star-label">{star} ★</span>
                        <div
                          className="idet-dist-track"
                          role="progressbar"
                          aria-valuenow={percent}
                          aria-valuemin="0"
                          aria-valuemax="100"
                        >
                          <div className="idet-dist-fill" style={{ width: `${percent}%` }} />
                        </div>
                        <span className="idet-dist-count">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Review Submission / Editing Form Card */}
              {showReviewForm && (
                <div className="idet-review-form-card" id="review-form-card">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "1rem",
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "1.1rem",
                        fontWeight: 700,
                        color: "var(--color-text-dark)",
                      }}
                    >
                      {editingReviewId ? "Edit Your Review" : `Write Your Review for ${name}`}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReviewForm(false);
                        setEditingReviewId(null);
                        setReviewFormError("");
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "1.4rem",
                        cursor: "pointer",
                        color: "#64748b",
                      }}
                      aria-label="Close review form"
                    >
                      &times;
                    </button>
                  </div>

                  {reviewFormError && (
                    <div
                      className="idet-inst-alert idet-inst-alert--error"
                      style={{ marginBottom: "1rem" }}
                    >
                      {reviewFormError}
                    </div>
                  )}
                  {reviewSuccessMsg && (
                    <div
                      className="idet-inst-alert idet-inst-alert--success"
                      style={{ marginBottom: "1rem" }}
                    >
                      {reviewSuccessMsg}
                    </div>
                  )}

                  <form onSubmit={handleSubmitReview}>
                    <div style={{ marginBottom: "1.25rem" }}>
                      <label className="idet-field-label" style={{ marginBottom: "0.4rem" }}>
                        Your Rating *
                      </label>
                      <StarPicker
                        rating={reviewForm.rating}
                        onChange={(val) => setReviewForm({ ...reviewForm, rating: val })}
                        disabled={savingReview}
                      />
                    </div>

                    <div className="idet-field-group" style={{ marginBottom: "1rem" }}>
                      <label htmlFor="review-title" className="idet-field-label">
                        Review Title / Headline (Optional)
                      </label>
                      <input
                        id="review-title"
                        type="text"
                        className="idet-field-input"
                        placeholder="e.g. Great faculty and practical curriculum"
                        value={reviewForm.title}
                        onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                        maxLength={120}
                        disabled={savingReview}
                      />
                    </div>

                    <div className="idet-field-group" style={{ marginBottom: "1.25rem" }}>
                      <label htmlFor="review-comment" className="idet-field-label">
                        Your Feedback / Review *
                      </label>
                      <textarea
                        id="review-comment"
                        className="idet-field-textarea"
                        rows={4}
                        placeholder="Share details about teaching quality, infrastructure, batch environment, or overall experience (min 5 characters)..."
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                        required
                        minLength={5}
                        maxLength={2000}
                        disabled={savingReview}
                      />
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.78rem",
                          color: "#64748b",
                          marginTop: "0.25rem",
                        }}
                      >
                        <span>Minimum 5 characters required</span>
                        <span>{reviewForm.comment.length}/2000</span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="idet-btn-cancel"
                        onClick={() => {
                          setShowReviewForm(false);
                          setEditingReviewId(null);
                        }}
                        disabled={savingReview}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="idet-apply-btn"
                        disabled={savingReview}
                      >
                        {savingReview
                          ? "Submitting..."
                          : editingReviewId
                          ? "Update Review"
                          : "Publish Review"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Individual Reviews List */}
              {loadingReviews ? (
                <div style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                  Loading reviews...
                </div>
              ) : reviews.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "2.5rem 1.5rem",
                    backgroundColor: "#f8fafc",
                    borderRadius: "0.75rem",
                    border: "1px dashed #cbd5e1",
                    color: "#64748b",
                    marginTop: "1rem",
                  }}
                >
                  <p style={{ margin: "0 0 0.5rem", fontWeight: 600, color: "#334155" }}>
                    No reviews yet for {name}
                  </p>
                  <p style={{ margin: 0, fontSize: "0.875rem" }}>
                    Be the first student to review this institute and help other learners make informed decisions!
                  </p>
                </div>
              ) : (
                <div className="idet-reviews-list">
                  {reviews.map((rev) => {
                    const isAuthor =
                      (userReview && userReview._id === rev._id) ||
                      (student &&
                        rev.student &&
                        (rev.student._id === student._id || rev.student === student._id));
                    return (
                      <div key={rev._id} className="idet-review-item" id={`review-${rev._id}`}>
                        <div className="idet-review-header">
                          <div>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.5rem",
                                flexWrap: "wrap",
                              }}
                            >
                              <span className="idet-reviewer-name">
                                {rev.studentName || rev.student?.name || "Student"}
                              </span>
                              {isAuthor && (
                                <span
                                  style={{
                                    backgroundColor: "#e0f2fe",
                                    color: "#0369a1",
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    padding: "0.15rem 0.45rem",
                                    borderRadius: "9999px",
                                  }}
                                >
                                  Your Review
                                </span>
                              )}
                              <span className="idet-review-date">{formatDate(rev.createdAt)}</span>
                            </div>
                            <div style={{ marginTop: "0.35rem" }}>
                              <StarRating rating={rev.rating} size={15} />
                            </div>
                          </div>

                          {/* Author edit/delete actions OR report action */}
                          <div className="idet-review-actions">
                            {isAuthor ? (
                              <>
                                <button
                                  type="button"
                                  className="idet-review-btn idet-review-btn--edit"
                                  onClick={() => handleOpenEditReview(rev)}
                                  title="Edit your review"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="idet-review-btn idet-review-btn--delete"
                                  onClick={() => handleDeleteReview(rev._id)}
                                  title="Delete your review"
                                >
                                  Delete
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="idet-review-btn idet-review-btn--report"
                                onClick={() => handleReportReview(rev)}
                                title="Report inappropriate review"
                              >
                                Report
                              </button>
                            )}
                          </div>
                        </div>

                        {rev.title && <h4 className="idet-review-title">{rev.title}</h4>}
                        <p className="idet-review-comment">{rev.comment}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </article>
      </div>

      {/* ── Apply Modal ── */}
      {showApplyModal && (
        <div
          className="idet-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setShowApplyModal(false);
            }
          }}
        >
          <div className="idet-modal">
            <div className="idet-modal-header">
              <h3 id="apply-modal-title" className="idet-modal-title">
                Apply to {name}
              </h3>
              <button
                type="button"
                className="idet-modal-close"
                onClick={() => setShowApplyModal(false)}
                disabled={submitting}
                aria-label="Close dialog"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleApplySubmit}>
              <div className="idet-modal-body">
                {applyError && (
                  <div className="idet-inst-alert idet-inst-alert--error" role="alert">
                    {applyError}
                  </div>
                )}
                {applySuccess && (
                  <div className="idet-inst-alert idet-inst-alert--success" role="alert">
                    {applySuccess}
                  </div>
                )}

                {/* Applicant Summary Preview */}
                <div className="idet-applicant-preview">
                  <div className="idet-applicant-preview-item">
                    Applicant Name:
                    <strong>{student?.name || "Student"}</strong>
                  </div>
                  <div className="idet-applicant-preview-item">
                    Email Address:
                    <strong>{student?.email || "—"}</strong>
                  </div>
                  <div className="idet-applicant-preview-item">
                    Contact Phone:
                    <strong>{student?.phone || "—"}</strong>
                  </div>
                  <div className="idet-applicant-preview-item">
                    Qualification:
                    <strong>{student?.qualification || "General"}</strong>
                  </div>
                </div>

                {/* Course Selection */}
                <div className="idet-field-group">
                  <label htmlFor="apply-course" className="idet-field-label">
                    Select Program / Course *
                  </label>
                  {instituteCourses.length > 0 || (Array.isArray(courses) && courses.length > 0) ? (
                    <select
                      id="apply-course"
                      className="idet-field-select"
                      value={applyForm.course}
                      onChange={(e) => setApplyForm({ ...applyForm, course: e.target.value })}
                      required
                    >
                      {instituteCourses.map((c) => (
                        <option key={c._id} value={c.title}>
                          {c.title} ({c.duration || "Flexible"} • {formatFees(c.fees)})
                        </option>
                      ))}
                      {Array.isArray(courses) &&
                        courses
                          .filter((cName) => !instituteCourses.some((ic) => ic.title === cName))
                          .map((cName, idx) => (
                            <option key={`${cName}-${idx}`} value={cName}>
                              {cName}
                            </option>
                          ))}
                      <option value="General Admission">General Admission (Other)</option>
                    </select>
                  ) : (
                    <input
                      id="apply-course"
                      type="text"
                      className="idet-field-input"
                      value={applyForm.course}
                      onChange={(e) => setApplyForm({ ...applyForm, course: e.target.value })}
                      placeholder="e.g. Full Stack Development"
                      required
                    />
                  )}
                </div>

                {/* Statement of purpose / personal message */}
                <div className="idet-field-group">
                  <label htmlFor="apply-statement" className="idet-field-label">
                    Statement / Note to Institute (Optional)
                  </label>
                  <textarea
                    id="apply-statement"
                    className="idet-field-textarea"
                    rows={3}
                    placeholder="Briefly state your background, career goals, or why you'd like to join..."
                    value={applyForm.statement}
                    onChange={(e) => setApplyForm({ ...applyForm, statement: e.target.value })}
                    maxLength={1000}
                  />
                </div>
              </div>

              <div className="idet-modal-footer">
                <button
                  type="button"
                  className="idet-btn-cancel"
                  onClick={() => setShowApplyModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="submit-admission-application-btn"
                  className="idet-apply-btn"
                  disabled={submitting}
                >
                  {submitting ? "Submitting Application..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default InstituteDetail;
