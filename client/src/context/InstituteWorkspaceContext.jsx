import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useInstituteAuth } from "./InstituteAuthContext";
import { InstituteWorkspaceContext } from "./useInstituteWorkspace";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

function computeReviewStats(list, fallbackRating) {
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  list.forEach((r) => {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    dist[star] = (dist[star] || 0) + 1;
  });
  return {
    averageRating: Number(fallbackRating || 0),
    totalReviews: list.length,
    distribution: dist,
  };
}

export function InstituteWorkspaceProvider({ children }) {
  const { institute, token, logout, updateInstitute } = useInstituteAuth();
  const navigate = useNavigate();

  const [profileLoading, setProfileLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState(null);

  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState(null);

  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(true);
  const [enrollmentsError, setEnrollmentsError] = useState(null);

  const [transactions, setTransactions] = useState([]);
  const [revenueSummary, setRevenueSummary] = useState({
    totalRevenue: 0,
    completedCount: 0,
    pendingCount: 0,
    failedCount: 0,
  });
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState(null);

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate("/institute/login", { replace: true });
  }, [logout, navigate]);

  const refreshProfile = useCallback(async () => {
    if (!token) return;
    setProfileLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/institutes/me/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) return handleUnauthorized();
      if (res.ok) {
        const data = await res.json();
        if (data.institute) updateInstitute(data.institute);
      }
    } catch (err) {
      console.error("Failed to refresh institute profile:", err);
    } finally {
      setProfileLoading(false);
    }
  }, [token, handleUnauthorized, updateInstitute]);

  const refreshCourses = useCallback(async () => {
    if (!token) return;
    setCoursesLoading(true);
    setCoursesError(null);
    try {
      const res = await fetch(`${API_BASE}/api/courses/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) return handleUnauthorized();
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Failed to load courses (${res.status})`);
      setCourses(Array.isArray(data.courses) ? data.courses : []);
    } catch (err) {
      setCoursesError(err.message || "Failed to load courses");
    } finally {
      setCoursesLoading(false);
    }
  }, [token, handleUnauthorized]);

  const refreshApplications = useCallback(async () => {
    if (!token) return;
    setApplicationsLoading(true);
    setApplicationsError(null);
    try {
      const res = await fetch(`${API_BASE}/api/applications/institute`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) return handleUnauthorized();
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Failed to load applications (${res.status})`);
      setApplications(Array.isArray(data.applications) ? data.applications : []);
    } catch (err) {
      setApplicationsError(err.message || "Failed to load applications");
    } finally {
      setApplicationsLoading(false);
    }
  }, [token, handleUnauthorized]);

  const refreshEnrollments = useCallback(async () => {
    if (!token) return;
    setEnrollmentsLoading(true);
    setEnrollmentsError(null);
    try {
      const res = await fetch(`${API_BASE}/api/payments/institute-enrollments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) return handleUnauthorized();
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Failed to load enrollments (${res.status})`);
      setEnrollments(Array.isArray(data.enrollments) ? data.enrollments : []);
    } catch (err) {
      setEnrollmentsError(err.message || "Failed to load enrolled students");
    } finally {
      setEnrollmentsLoading(false);
    }
  }, [token, handleUnauthorized]);

  const refreshTransactions = useCallback(async () => {
    if (!token) return;
    setTransactionsLoading(true);
    setTransactionsError(null);
    try {
      const res = await fetch(`${API_BASE}/api/payments/institute-transactions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) return handleUnauthorized();
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Failed to load transactions (${res.status})`);
      setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
      if (data.summary) setRevenueSummary(data.summary);
    } catch (err) {
      setTransactionsError(err.message || "Failed to load payment transactions");
    } finally {
      setTransactionsLoading(false);
    }
  }, [token, handleUnauthorized]);

  const instId = institute?._id || institute?.id;
  const instRating = institute?.rating;

  const refreshReviews = useCallback(async () => {
    if (!instId) return;
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const res = await fetch(`${API_BASE}/api/reviews/institute/${instId}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Failed to load reviews (${res.status})`);
      const list = Array.isArray(data.reviews) ? data.reviews : [];
      setReviews(list);
      const stats = computeReviewStats(list, data.averageRating || instRating);
      setReviewStats({
        ...stats,
        totalReviews: Number(data.totalReviews ?? list.length),
      });
    } catch (err) {
      setReviewsError(err.message || "Failed to load reviews");
    } finally {
      setReviewsLoading(false);
    }
  }, [instId, instRating]);

  // Initial workspace bootstrap (all setState calls happen asynchronously after await)
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const authHeader = { Authorization: `Bearer ${token}` };

    async function loadWorkspace() {
      const [profRes, coursesRes, appsRes, enrRes, txRes] = await Promise.allSettled([
        fetch(`${API_BASE}/api/institutes/me/profile`, { headers: authHeader }),
        fetch(`${API_BASE}/api/courses/my`, { headers: authHeader }),
        fetch(`${API_BASE}/api/applications/institute`, { headers: authHeader }),
        fetch(`${API_BASE}/api/payments/institute-enrollments`, { headers: authHeader }),
        fetch(`${API_BASE}/api/payments/institute-transactions`, { headers: authHeader }),
      ]);

      if (cancelled) return;

      const responses = [profRes, coursesRes, appsRes, enrRes, txRes];
      if (responses.some((r) => r.status === "fulfilled" && r.value.status === 401)) {
        handleUnauthorized();
        return;
      }

      if (profRes.status === "fulfilled" && profRes.value.ok) {
        const d = await profRes.value.json().catch(() => ({}));
        if (!cancelled && d.institute) updateInstitute(d.institute);
      }
      if (!cancelled) setProfileLoading(false);

      if (coursesRes.status === "fulfilled") {
        const d = await coursesRes.value.json().catch(() => ({}));
        if (!cancelled) {
          if (coursesRes.value.ok) {
            setCourses(Array.isArray(d.courses) ? d.courses : []);
          } else {
            setCoursesError(d.message || `Failed to load courses (${coursesRes.value.status})`);
          }
          setCoursesLoading(false);
        }
      } else if (!cancelled) {
        setCoursesError("Failed to load courses");
        setCoursesLoading(false);
      }

      if (appsRes.status === "fulfilled") {
        const d = await appsRes.value.json().catch(() => ({}));
        if (!cancelled) {
          if (appsRes.value.ok) {
            setApplications(Array.isArray(d.applications) ? d.applications : []);
          } else {
            setApplicationsError(d.message || `Failed to load applications (${appsRes.value.status})`);
          }
          setApplicationsLoading(false);
        }
      } else if (!cancelled) {
        setApplicationsError("Failed to load applications");
        setApplicationsLoading(false);
      }

      if (enrRes.status === "fulfilled") {
        const d = await enrRes.value.json().catch(() => ({}));
        if (!cancelled) {
          if (enrRes.value.ok) {
            setEnrollments(Array.isArray(d.enrollments) ? d.enrollments : []);
          } else {
            setEnrollmentsError(d.message || `Failed to load enrollments (${enrRes.value.status})`);
          }
          setEnrollmentsLoading(false);
        }
      } else if (!cancelled) {
        setEnrollmentsError("Failed to load enrolled students");
        setEnrollmentsLoading(false);
      }

      if (txRes.status === "fulfilled") {
        const d = await txRes.value.json().catch(() => ({}));
        if (!cancelled) {
          if (txRes.value.ok) {
            setTransactions(Array.isArray(d.transactions) ? d.transactions : []);
            if (d.summary) setRevenueSummary(d.summary);
          } else {
            setTransactionsError(d.message || `Failed to load transactions (${txRes.value.status})`);
          }
          setTransactionsLoading(false);
        }
      } else if (!cancelled) {
        setTransactionsError("Failed to load payment transactions");
        setTransactionsLoading(false);
      }
    }

    loadWorkspace();
    return () => {
      cancelled = true;
    };
  }, [token, handleUnauthorized, updateInstitute]);

  // Fetch institute reviews asynchronously when institute ID is available
  useEffect(() => {
    if (!instId) return;
    let cancelled = false;

    async function loadReviews() {
      try {
        const res = await fetch(`${API_BASE}/api/reviews/institute/${instId}`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setReviewsError(data.message || `Failed to load reviews (${res.status})`);
          return;
        }
        const list = Array.isArray(data.reviews) ? data.reviews : [];
        setReviews(list);
        const stats = computeReviewStats(list, data.averageRating || instRating);
        setReviewStats({
          ...stats,
          totalReviews: Number(data.totalReviews ?? list.length),
        });
      } catch (err) {
        if (!cancelled) setReviewsError(err.message || "Failed to load reviews");
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    }

    loadReviews();
    return () => {
      cancelled = true;
    };
  }, [instId, instRating]);

  const value = {
    API_BASE,
    institute,
    token,
    logout,
    updateInstitute,
    profileLoading,
    refreshProfile,
    courses,
    setCourses,
    coursesLoading,
    coursesError,
    refreshCourses,
    applications,
    setApplications,
    applicationsLoading,
    applicationsError,
    refreshApplications,
    enrollments,
    enrollmentsLoading,
    enrollmentsError,
    refreshEnrollments,
    transactions,
    revenueSummary,
    transactionsLoading,
    transactionsError,
    refreshTransactions,
    reviews,
    reviewStats,
    reviewsLoading,
    reviewsError,
    refreshReviews,
  };

  return (
    <InstituteWorkspaceContext.Provider value={value}>
      {children}
    </InstituteWorkspaceContext.Provider>
  );
}
