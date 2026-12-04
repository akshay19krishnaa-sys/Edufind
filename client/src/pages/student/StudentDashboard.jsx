import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useFavorites } from "../../context/FavoritesContext";
import { getCompareList } from "../../utils/compareStorage";
import AIChatWidget from "../../components/chat/AIChatWidget";
import "../../styles/StudentDashboard.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];
const QUALIFICATION_OPTIONS = [
  "SSLC",
  "Higher Secondary (+2)",
  "Diploma",
  "ITI",
  "Undergraduate",
  "Postgraduate",
  "Other",
];
const PHONE_REGEX = /^[+\d][\d\s-]{7,18}\d$/;

/* ── Tiny inline SVG icons (no external dependency) ── */
const Icon = {
  menu: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  ),
  close: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  ),
  home: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M1.5 7L8 1.5 14.5 7V14.5H10V10H6v4.5H1.5V7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  ),
  explore: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M10.5 5.5L7 9M5.5 10.5l1.5-1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M10.5 5.5L9 7M5.5 10.5L7 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  compare: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.5" y="3" width="5" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="9.5" y="3" width="5" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M7 8h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  courses: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.5" y="2" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M6 14h4M8 11v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  heart: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
  applications: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2.5" y="1.5" width="11" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5 5.5h6M5 8h6M5 10.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  enrolled: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2.5 14c0-3.038 2.462-5.5 5.5-5.5s5.5 2.462 5.5 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M10 11.5l1.5 1.5 2-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  creditCard: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
      <line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  ),
  receipt: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="10" x2="16" y2="10" />
      <line x1="8" y1="14" x2="12" y2="14" />
    </svg>
  ),
  profile: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2 14c0-3.038 2.686-5.5 6-5.5s6 2.462 6 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  logout: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6 2H2.5A1.5 1.5 0 001 3.5v9A1.5 1.5 0 002.5 14H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M10.5 11l3.5-3-3.5-3M14 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  email: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="3" width="12" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M1 4l6 4 6-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  ),
  phone: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M9.5 12.5c-4.4 0-8-3.6-8-8 0-.5.4-.9.9-1.3l1.2-.8c.4-.3.9-.1 1.1.3l.8 1.8c.2.4 0 .9-.4 1.1l-.6.4c.5 1.3 1.5 2.3 2.8 2.8l.4-.6c.3-.4.8-.6 1.1-.4l1.8.8c.4.2.6.7.3 1.1l-.8 1.2c-.4.5-.8.9-1.3.9-.1-.3-.3-.3-.3-.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    </svg>
  ),
  gender: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M9 2l2-2M11 0h-2M11 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  ),
  qualification: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1L13 4.5l-6 3.5L1 4.5 7 1z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M4 6.5V10c1 1 5 1 6 0V6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  ),
  arrow: (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
      <path d="M2.5 6.5h8M7 3l3.5 3.5L7 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  location: (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
      <path d="M6.5 1C4.567 1 3 2.567 3 4.5c0 2.625 3.5 7.5 3.5 7.5S10 7.125 10 4.5C10 2.567 8.433 1 6.5 1z" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="6.5" cy="4.5" r="1.2" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  ),
  verified: (
    <svg width="12" height="12" viewBox="0 0 11 11" fill="none" aria-hidden="true">
      <path d="M2 5.5l2.5 2.5L9 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  external: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M12 9v4a1 1 0 01-1 1H3a1 1 0 01-1-1V5a1 1 0 011-1h4M9 2h5v5M6.5 9.5L14 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

/* ── Utility: initials ── */
function initials(name = "") {
  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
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

/* ── Sidebar nav items definition ── */
const NAV_ITEMS = [
  {
    group: "Discover",
    items: [
      { id: "overview",     label: "Overview",             icon: "home",         type: "section" },
      { id: "institutes",   label: "Explore Institutes",   icon: "explore",      href: "/institutes" },
      { id: "compare",      label: "Compare Institutes",   icon: "compare",      href: "/compare" },
      { id: "courses",      label: "Online Courses",       icon: "courses",      href: "/courses" },
    ],
  },
  {
    group: "My Activity",
    items: [
      { id: "favorites",    label: "Saved Favorites",      icon: "heart",        type: "section", available: true },
      { id: "applications", label: "My Applications",      icon: "applications", type: "section", available: true },
      { id: "enrolled",     label: "My Enrolled Courses",  icon: "enrolled",     type: "section", available: true },
      { id: "payments",     label: "Payment History",      icon: "creditCard",   type: "section", available: true },
    ],
  },
  {
    group: "Account",
    items: [
      { id: "profile",      label: "My Profile",           icon: "profile",      type: "section" },
    ],
  },
];

/* ── Quick-action cards for the main content area ── */
const QUICK_CARDS = [
  {
    id: "institutes",
    title: "Explore Institutes",
    desc: "Browse and discover top-rated institutes near you.",
    icon: "explore",
    color: "teal",
    href: "/institutes",
    cta: "Browse now",
    available: true,
  },
  {
    id: "compare",
    title: "Compare Institutes",
    desc: "Side-by-side comparison of fees, courses & ratings.",
    icon: "compare",
    color: "blue",
    href: "/compare",
    cta: "Compare",
    available: true,
  },
  {
    id: "courses",
    title: "Online Courses",
    desc: "Explore professional online courses & certifications.",
    icon: "courses",
    color: "amber",
    href: "/courses",
    cta: "Explore",
    available: true,
  },
  {
    id: "favorites",
    title: "Saved Favorites",
    desc: "Shortlist and revisit your favorite partner institutes.",
    icon: "heart",
    color: "rose",
    section: "favorites",
    cta: "View Favorites",
    available: true,
  },
  {
    id: "applications",
    title: "My Applications",
    desc: "Track the status of your institute applications.",
    icon: "applications",
    color: "violet",
    section: "applications",
    cta: "View Applications",
    available: true,
  },
  {
    id: "enrolled",
    title: "Enrolled Courses",
    desc: "View verified admissions and enrolled course tracks.",
    icon: "enrolled",
    color: "green",
    section: "enrolled",
    cta: "View Enrollments",
    available: true,
  },
  {
    id: "payments",
    title: "Payment History",
    desc: "Receipts and ledger of verified course payments.",
    icon: "creditCard",
    color: "amber",
    section: "payments",
    cta: "View Receipts",
    available: true,
  },
  {
    id: "profile",
    title: "My Profile",
    desc: "Update your personal details and preferences.",
    icon: "profile",
    color: "rose",
    section: "profile",
    cta: "Edit",
    available: true,
  },
];

/* ══════════════════════════════════════════════════════
   StudentDashboard
══════════════════════════════════════════════════════ */
function StudentDashboard() {
  const { student, token, logout, updateStudent } = useAuth();
  const { favoritesList, toggleFavorite, actionPendingId, refreshFavorites, loading: loadingFavs } = useFavorites();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(
    location.state?.section || "overview"
  );

  useEffect(() => {
    if (location.state?.section) {
      setActiveSection(location.state.section);
    }
  }, [location.state]);

  // Real Applications State
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [appsError, setAppsError] = useState(null);

  // Enrolled Courses State (Phase 9)
  const [enrollments, setEnrollments] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [enrollmentsError, setEnrollmentsError] = useState(null);

  // Payment History State (Phase 9)
  const [paymentsList, setPaymentsList] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [paymentsError, setPaymentsError] = useState(null);

  const fetchApplications = useCallback(async () => {
    if (!token) return;
    setLoadingApps(true);
    setAppsError(null);

    try {
      const res = await fetch(`${API_BASE}/api/applications/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed with status ${res.status}`);
      }

      const data = await res.json();
      setApplications(Array.isArray(data.applications) ? data.applications : []);
    } catch (err) {
      setAppsError(err.message || "Failed to load applications");
    } finally {
      setLoadingApps(false);
    }
  }, [token, logout, navigate]);

  const fetchEnrollments = useCallback(async () => {
    if (!token) return;
    setLoadingEnrollments(true);
    setEnrollmentsError(null);

    try {
      const res = await fetch(`${API_BASE}/api/payments/my-enrollments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setEnrollments(Array.isArray(data.enrollments) ? data.enrollments : []);
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to load enrollments");
      }
    } catch (err) {
      setEnrollmentsError(err.message || "Failed to load enrolled courses");
    } finally {
      setLoadingEnrollments(false);
    }
  }, [token]);

  const fetchPayments = useCallback(async () => {
    if (!token) return;
    setLoadingPayments(true);
    setPaymentsError(null);

    try {
      const res = await fetch(`${API_BASE}/api/payments/my-payments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setPaymentsList(Array.isArray(data.payments) ? data.payments : []);
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to load payment history");
      }
    } catch (err) {
      setPaymentsError(err.message || "Failed to load payment ledger");
    } finally {
      setLoadingPayments(false);
    }
  }, [token]);

  useEffect(() => {
    fetchApplications();
    fetchEnrollments();
    fetchPayments();
  }, [fetchApplications, fetchEnrollments, fetchPayments]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleNavClick = (item) => {
    setSidebarOpen(false);
    if (item.href) {
      navigate(item.href);
    } else if (item.type === "section") {
      setActiveSection(item.id);
    }
  };

  const handleCardClick = (card) => {
    if (card.href) {
      navigate(card.href);
    } else if (card.section) {
      setActiveSection(card.section);
    }
  };

  const studentName  = student?.name  || "Student";
  const studentEmail = student?.email || "";
  const avatarText   = initials(studentName);

  /* ── Sidebar JSX ── */
  const Sidebar = (
    <aside className={`sd-sidebar${sidebarOpen ? " sd-sidebar--open" : ""}`} aria-label="Dashboard navigation">
      {/* Header */}
      <div className="sd-sidebar-header">
        <Link to="/" className="sd-brand" onClick={() => setSidebarOpen(false)} aria-label="EduFind Home">
          <span className="sd-brand-pill">
            <img
              src="/images/edufind-logo-clean.png"
              alt="EduFind"
              className="sd-brand-logo"
            />
          </span>
        </Link>
        <button
          type="button"
          className="sd-sidebar-close"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        >
          {Icon.close}
        </button>
      </div>

      {/* Profile mini */}
      <div className="sd-profile-mini">
        <div className="sd-avatar">{avatarText}</div>
        <p className="sd-profile-name">{studentName}</p>
        <p className="sd-profile-email">{studentEmail}</p>
      </div>

      {/* Navigation */}
      <nav className="sd-nav">
        {NAV_ITEMS.map(({ group, items }) => (
          <div key={group}>
            <p className="sd-nav-label">{group}</p>
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sd-nav-item${activeSection === item.id ? " sd-nav-item--active" : ""}`}
                onClick={() => handleNavClick(item)}
              >
                <span className="sd-nav-icon">{Icon[item.icon]}</span>
                {item.label}
                {!item.available && item.type === "section" && item.id !== "overview" && item.id !== "profile" && (
                  <span className="sd-nav-badge">Soon</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer / Logout */}
      <div className="sd-sidebar-footer">
        <button
          type="button"
          className="sd-nav-item sd-nav-item--logout"
          onClick={handleLogout}
          id="student-logout-btn"
        >
          <span className="sd-nav-icon">{Icon.logout}</span>
          Logout
        </button>
      </div>
    </aside>
  );

  /* ── Section content ── */
  const renderSection = () => {
    switch (activeSection) {
      case "applications":
        if (loadingApps) {
          return (
            <div className="sd-apps-loading" aria-live="polite">
              <div className="inst-spinner" role="status" aria-label="Loading your applications..." />
              <p>Fetching your admission applications...</p>
            </div>
          );
        }

        if (appsError) {
          return (
            <div className="sd-apps-error" role="alert">
              <h2 className="sd-apps-error-title">Unable to Load Applications</h2>
              <p className="sd-apps-error-desc">{appsError}</p>
              <button
                type="button"
                className="sd-retry-btn"
                onClick={fetchApplications}
              >
                Try Again
              </button>
            </div>
          );
        }

        if (applications.length === 0) {
          return (
            <EmptySection
              icon="applications"
              title="No Applications Yet"
              body="You haven't applied to any institutes yet. Explore accredited institutes and submit your first admission application."
              actionLabel="Explore Institutes"
              actionHref="/institutes"
            />
          );
        }

        return (
          <ApplicationsSection
            applications={applications}
            onRefresh={fetchApplications}
          />
        );

      case "favorites":
        return (
          <FavoritesSection
            favorites={favoritesList}
            loading={loadingFavs}
            onToggleFavorite={toggleFavorite}
            onRefresh={refreshFavorites}
            actionPendingId={actionPendingId}
          />
        );
      case "enrolled":
        return (
          <EnrolledCoursesSection
            enrollments={enrollments}
            loading={loadingEnrollments}
            error={enrollmentsError}
            onRefresh={fetchEnrollments}
          />
        );
      case "payments":
        return (
          <PaymentHistorySection
            payments={paymentsList}
            loading={loadingPayments}
            error={paymentsError}
            onRefresh={fetchPayments}
          />
        );
      case "profile":
        return (
          <ProfileSection
            student={student}
            token={token}
            onUpdateStudent={updateStudent}
          />
        );
      default:
        return (
          <OverviewSection
            student={student}
            applicationsCount={applications.length}
            enrolledCount={enrollments.length}
            favoritesCount={favoritesList.length}
            compareCount={getCompareList().length}
            onCardClick={handleCardClick}
          />
        );
    }
  };

  return (
    <div className="sd-shell">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="sd-backdrop sd-backdrop--visible"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      {Sidebar}

      {/* Main */}
      <div className="sd-main">
        {/* Topbar */}
        <header className="sd-topbar">
          <div className="sd-topbar-left">
            <button
              type="button"
              className="sd-menu-btn"
              aria-label="Open menu"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(true)}
            >
              {Icon.menu}
            </button>
            <span className="sd-topbar-title">Student Dashboard</span>
          </div>
          <div className="sd-topbar-right">
            <div className="sd-topbar-avatar" aria-hidden="true">{avatarText}</div>
          </div>
        </header>

        {/* Content */}
        <main className="sd-content">
          <div key={activeSection} className="anim-fade-up">
            {renderSection()}
          </div>
        </main>
      </div>
      <AIChatWidget />
    </div>
  );
}

/* ── Overview section ── */
function OverviewSection({ student, applicationsCount, enrolledCount = 0, favoritesCount = 0, compareCount = 0, onCardClick }) {
  const studentName = student?.name || "Student";
  const firstName   = studentName.split(" ")[0];

  return (
    <>
      {/* Welcome */}
      <div className="sd-welcome">
        <h1 className="sd-welcome-greeting">
          Welcome back, <span>{firstName}</span> 👋
        </h1>
        <p className="sd-welcome-sub">
          Here's an overview of your EduFind activity.
        </p>
      </div>

      {/* Stats */}
      <div className="sd-stats-row">
        <div className="sd-stat-card">
          <p className="sd-stat-number">{applicationsCount}</p>
          <p className="sd-stat-label">Applications</p>
        </div>
        <div
          className="sd-stat-card"
          style={{ cursor: "pointer" }}
          onClick={() => onCardClick({ section: "enrolled" })}
          title="View enrolled courses"
        >
          <p className="sd-stat-number">{enrolledCount}</p>
          <p className="sd-stat-label">Enrolled Courses</p>
        </div>
        <div
          className="sd-stat-card"
          style={{ cursor: "pointer" }}
          onClick={() => onCardClick({ section: "favorites" })}
          title="View your saved favorites"
        >
          <p className="sd-stat-number">{favoritesCount}</p>
          <p className="sd-stat-label">Saved Institutes</p>
        </div>
        <div className="sd-stat-card">
          <p className="sd-stat-number">{compareCount}</p>
          <p className="sd-stat-label">Comparisons</p>
        </div>
      </div>

      {/* Profile summary */}
      <div className="sd-section-header">
        <h2 className="sd-section-title">Profile Summary</h2>
        <div className="sd-section-divider" />
      </div>
      <ProfileCard student={student} />

      {/* Quick actions */}
      <div className="sd-section-header">
        <h2 className="sd-section-title">Quick Actions</h2>
        <div className="sd-section-divider" />
      </div>
      <div className="sd-cards-grid">
        {QUICK_CARDS.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`sd-card sd-card--${card.color}`}
            onClick={() => onCardClick(card)}
            id={`dashboard-card-${card.id}`}
          >
            <div className="sd-card-icon-wrap">{Icon[card.icon]}</div>
            <p className="sd-card-title">{card.title}</p>
            <p className="sd-card-desc">{card.desc}</p>
            <span className="sd-card-arrow">
              {card.cta} {Icon.arrow}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

/* ── Saved Favorites Section ── */
function FavoritesSection({
  favorites = [],
  loading,
  onToggleFavorite,
  onRefresh,
  actionPendingId,
}) {
  if (loading && favorites.length === 0) {
    return (
      <div className="sd-apps-loading" aria-live="polite">
        <div className="inst-spinner" role="status" aria-label="Loading your saved favorites..." />
        <p>Fetching your saved favorites...</p>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <EmptySection
        icon="heart"
        title="No Saved Favorites"
        body="You haven't saved any institutes yet. Explore accredited partner institutes and click the heart icon on any card to shortlist them here."
        actionLabel="Explore Institutes"
        actionHref="/institutes"
      />
    );
  }

  return (
    <>
      <div className="sd-welcome" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 className="sd-welcome-greeting">
            Saved <span>Favorites</span>
          </h1>
          <p className="sd-welcome-sub">
            Your shortlisted colleges and institutes, ready for quick access and admission applications.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button
            type="button"
            onClick={onRefresh}
            className="sd-empty-action"
            style={{ marginTop: 0 }}
          >
            Refresh
          </button>
          <Link
            to="/institutes"
            className="sd-btn-primary"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
          >
            + Browse More
          </Link>
        </div>
      </div>

      <div className="inst-grid" style={{ marginTop: "1rem" }}>
        {favorites.map((inst) => {
          const { _id, name, description, location, courses = [], fees, duration, image, logo, coverImage, isVerified } = inst;
          const displayCourses = Array.isArray(courses) ? courses.slice(0, 3) : [];
          const feesLabel = fees != null && fees !== "" ? (Number(fees) === 0 ? "Free" : `₹${Number(fees).toLocaleString("en-IN")}`) : null;
          const initialsText = initials(name || "Institute");
          const rawImg = logo || coverImage || image;
          const imgSrc = rawImg
            ? rawImg.startsWith("http")
              ? rawImg
              : `${API_BASE}/${rawImg.replace(/^\//, "")}`
            : null;

          const isPending = actionPendingId === _id;

          return (
            <article key={_id} className="inst-card" aria-label={name}>
              <div className="inst-card-img-wrap">
                <button
                  type="button"
                  className="inst-fav-btn inst-fav-btn--active"
                  onClick={() => onToggleFavorite(_id)}
                  disabled={isPending}
                  title="Remove from favorites"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="#e11d48" stroke="#e11d48" strokeWidth="2.2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>

                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={name}
                    className="inst-card-img"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      e.currentTarget.nextSibling.style.display = "flex";
                    }}
                  />
                ) : null}
                <div
                  className="inst-card-img-placeholder"
                  style={{ display: imgSrc ? "none" : "flex" }}
                  aria-hidden="true"
                >
                  {initialsText}
                </div>
                {isVerified && <span className="inst-verified-badge">✓ Verified</span>}
              </div>

              <div className="inst-card-body">
                <h2 className="inst-card-name">
                  <Link to={`/institutes/${_id}`} style={{ color: "inherit", textDecoration: "none" }}>
                    {name}
                  </Link>
                </h2>

                {location && <span className="inst-card-location">📍 {location}</span>}

                {description && <p className="inst-card-desc">{description}</p>}

                {displayCourses.length > 0 && (
                  <div className="inst-courses-wrap">
                    {displayCourses.map((c) => (
                      <span key={c} className="inst-course-pill">
                        {c}
                      </span>
                    ))}
                  </div>
                )}

                <div className="inst-card-meta">
                  {feesLabel && (
                    <span className="inst-meta-item">
                      💰 <strong>{feesLabel}</strong>
                    </span>
                  )}
                  {duration && (
                    <span className="inst-meta-item">
                      ⏱ <strong>{duration}</strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="inst-card-footer" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  type="button"
                  className="fav-card-remove-btn"
                  onClick={() => onToggleFavorite(_id)}
                  disabled={isPending}
                >
                  ✕ Remove
                </button>

                <Link to={`/institutes/${_id}`} className="inst-card-btn">
                  View Details &rarr;
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

/* ── Real Applications Section ── */
function ApplicationsSection({ applications, onRefresh }) {
  return (
    <>
      <div className="sd-welcome" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 className="sd-welcome-greeting">
            My <span>Applications</span>
          </h1>
          <p className="sd-welcome-sub">
            Track the status of your admission applications across institutes.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="sd-empty-action"
          style={{ marginTop: 0 }}
        >
          Refresh Status
        </button>
      </div>

      <div className="sd-apps-list">
        {applications.map((app) => {
          const inst = app.institute || {};
          const status = app.status || "pending";

          return (
            <div key={app._id} className="sd-app-card">
              <div className="sd-app-card-head">
                <div>
                  <h3 className="sd-app-inst-title">
                    {inst._id ? (
                      <Link to={`/institutes/${inst._id}`}>{inst.name || "Institute"}</Link>
                    ) : (
                      inst.name || "Institute"
                    )}
                  </h3>
                  {inst.location && (
                    <span className="sd-app-inst-location">
                      {Icon.location} {inst.location}
                    </span>
                  )}
                </div>

                <span className={`sd-app-status-badge sd-app-status-badge--${status}`}>
                  {status === "pending" && "Pending Review"}
                  {status === "accepted" && "Accepted"}
                  {status === "rejected" && "Not Accepted"}
                </span>
              </div>

              <div className="sd-app-details-grid">
                <div className="sd-app-detail-item">
                  Selected Course / Track:
                  <strong>
                    {app.courseId?.title ? (
                      app.courseId._id ? (
                        <Link to={`/courses/${app.courseId._id}`} style={{ color: "inherit", textDecoration: "underline" }}>
                          {app.courseId.title}
                        </Link>
                      ) : (
                        app.courseId.title
                      )
                    ) : (
                      app.course || "General Admission"
                    )}
                  </strong>
                  {app.courseId?.mode && (
                    <span style={{ fontSize: "0.78rem", color: "#64748b", display: "block", marginTop: "0.15rem" }}>
                      Mode: {app.courseId.mode} {app.courseId.duration ? `• ${app.courseId.duration}` : ""}
                    </span>
                  )}
                </div>
                <div className="sd-app-detail-item">
                  Application Date:
                  <strong>{formatDate(app.createdAt)}</strong>
                </div>
                <div className="sd-app-detail-item">
                  Decision Date:
                  <strong>{app.decisionDate ? formatDate(app.decisionDate) : "Awaiting Review"}</strong>
                </div>
                <div className="sd-app-detail-item">
                  Institute Verification:
                  <strong>{inst.isVerified ? "Verified Partner" : "Registered Partner"}</strong>
                </div>
              </div>

              {app.decisionNotes && (
                <div className="sd-app-notes">
                  <strong>Institute Note:</strong> {app.decisionNotes}
                </div>
              )}

              {app.overrideReason && (
                <div className="sd-app-notes" style={{ background: "#e0f2fe", color: "#0369a1", borderColor: "#bae6fd" }}>
                  <strong>Administrative Notice:</strong> Status update: &ldquo;{app.overrideReason}&rdquo;
                </div>
              )}

              <div className="sd-app-card-foot">
                <div className="sd-app-contacts">
                  {inst.contactEmail && (
                    <span>
                      Email: <a href={`mailto:${inst.contactEmail}`}>{inst.contactEmail}</a>
                    </span>
                  )}
                  {inst.contactPhone && (
                    <span>
                      Phone: <a href={`tel:${inst.contactPhone}`}>{inst.contactPhone}</a>
                    </span>
                  )}
                </div>

                {inst._id && (
                  <Link to={`/institutes/${inst._id}`} className="sd-app-view-btn">
                    View Institute Profile {Icon.external}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ── Profile card (summary) ── */
function ProfileCard({ student }) {
  if (!student) return null;
  const { name, email, phone, gender, qualification } = student;
  const av = initials(name || "");

  return (
    <div className="sd-profile-card">
      <div className="sd-profile-card-avatar">{av}</div>
      <div className="sd-profile-card-info">
        <h3 className="sd-profile-card-name">{name}</h3>
        <span className="sd-profile-card-role">Student</span>
        <div className="sd-profile-card-meta">
          {email && (
            <span className="sd-meta-item">
              {Icon.email}
              <strong>{email}</strong>
            </span>
          )}
          {phone && (
            <span className="sd-meta-item">
              {Icon.phone}
              <strong>{phone}</strong>
            </span>
          )}
          {gender && (
            <span className="sd-meta-item">
              {Icon.gender}
              <strong>{gender}</strong>
            </span>
          )}
          {qualification && (
            <span className="sd-meta-item">
              {Icon.qualification}
              <strong>{qualification}</strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Profile section (full page) ── */
function ProfileSection({ student, token, onUpdateStudent }) {
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordSection, setShowPasswordSection] = useState(false);

  // Profile Form state
  const [profileForm, setProfileForm] = useState({
    name: student?.name || "",
    phone: student?.phone || "",
    gender: student?.gender || "",
    qualification: student?.qualification || "",
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  // Password Form state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdErrors, setPwdErrors] = useState({});
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [pwdError, setPwdError] = useState("");

  // Keep form in sync when student prop updates
  useEffect(() => {
    if (student) {
      setProfileForm({
        name: student.name || "",
        phone: student.phone || "",
        gender: student.gender || "",
        qualification: student.qualification || "",
      });
    }
  }, [student]);

  // Sync fresh profile from server on mount
  useEffect(() => {
    if (!token) return;
    let isMounted = true;
    fetch(`${API_BASE}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data?.student && onUpdateStudent) {
          onUpdateStudent(data.student);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [token, onUpdateStudent]);

  // Profile Form handlers
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    setProfileErrors((prev) => ({ ...prev, [name]: "" }));
    setProfileError("");
    setProfileSuccess("");
  };

  const validateProfile = () => {
    const errs = {};
    if (!profileForm.name || !profileForm.name.trim()) {
      errs.name = "Full name is required";
    }
    if (!profileForm.phone || !profileForm.phone.trim()) {
      errs.phone = "Phone number is required";
    } else if (!PHONE_REGEX.test(profileForm.phone.trim())) {
      errs.phone = "Please enter a valid phone number (e.g. +91 9876543210)";
    }
    return errs;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSuccess("");
    setProfileError("");

    const errs = validateProfile();
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileForm.name.trim(),
          phone: profileForm.phone.trim(),
          gender: profileForm.gender || "",
          qualification: profileForm.qualification || "",
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || `Update failed with status ${res.status}`);
      }

      setProfileSuccess(data.message || "Profile details updated successfully!");
      if (data.student && onUpdateStudent) {
        onUpdateStudent(data.student);
      }
      setIsEditing(false);
    } catch (err) {
      setProfileError(err.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelEdit = () => {
    setProfileForm({
      name: student?.name || "",
      phone: student?.phone || "",
      gender: student?.gender || "",
      qualification: student?.qualification || "",
    });
    setProfileErrors({});
    setProfileError("");
    setIsEditing(false);
  };

  // Password Form handlers
  const handlePwdChange = (e) => {
    const { name, value } = e.target;
    setPwdForm((prev) => ({ ...prev, [name]: value }));
    setPwdErrors((prev) => ({ ...prev, [name]: "" }));
    setPwdError("");
    setPwdSuccess("");
  };

  const validatePwd = () => {
    const errs = {};
    if (!pwdForm.currentPassword) {
      errs.currentPassword = "Current password is required";
    }
    if (!pwdForm.newPassword) {
      errs.newPassword = "New password is required";
    } else if (pwdForm.newPassword.length < 6) {
      errs.newPassword = "New password must be at least 6 characters";
    }
    if (!pwdForm.confirmPassword) {
      errs.confirmPassword = "Confirm your new password";
    } else if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    } else if (pwdForm.currentPassword === pwdForm.newPassword) {
      errs.newPassword = "New password must be different from current password";
    }
    return errs;
  };

  const handlePwdSubmit = async (e) => {
    e.preventDefault();
    setPwdSuccess("");
    setPwdError("");

    const errs = validatePwd();
    if (Object.keys(errs).length > 0) {
      setPwdErrors(errs);
      return;
    }

    setSavingPwd(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
          confirmPassword: pwdForm.confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || `Password change failed with status ${res.status}`);
      }

      setPwdSuccess("Your password has been changed successfully!");
      setPwdForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setShowPasswordSection(false);
    } catch (err) {
      setPwdError(err.message || "Failed to change password");
    } finally {
      setSavingPwd(false);
    }
  };

  if (!student) return null;

  return (
    <div className="sd-profile-wrapper">
      <div className="sd-welcome" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 className="sd-welcome-greeting">My <span>Profile</span></h1>
          <p className="sd-welcome-sub">Manage your personal information and security credentials.</p>
        </div>
        <div className="sd-profile-toolbar">
          {!isEditing && (
            <button
              type="button"
              className="sd-btn-primary"
              onClick={() => {
                setIsEditing(true);
                setShowPasswordSection(false);
                setProfileSuccess("");
                setProfileError("");
              }}
            >
              {Icon.profile} Edit Profile
            </button>
          )}
          <button
            type="button"
            className="sd-btn-secondary"
            onClick={() => {
              setShowPasswordSection((prev) => !prev);
              setPwdSuccess("");
              setPwdError("");
            }}
          >
            🔒 {showPasswordSection ? "Hide Password Form" : "Change Password"}
          </button>
        </div>
      </div>

      {/* Global Alerts */}
      {profileSuccess && (
        <div className="sd-alert-banner sd-alert-banner--success" role="status">
          <span>✓ {profileSuccess}</span>
          <button type="button" className="sd-alert-close-btn" onClick={() => setProfileSuccess("")}>✕</button>
        </div>
      )}
      {profileError && (
        <div className="sd-alert-banner sd-alert-banner--error" role="alert">
          <span>⚠ {profileError}</span>
          <button type="button" className="sd-alert-close-btn" onClick={() => setProfileError("")}>✕</button>
        </div>
      )}
      {pwdSuccess && (
        <div className="sd-alert-banner sd-alert-banner--success" role="status">
          <span>✓ {pwdSuccess}</span>
          <button type="button" className="sd-alert-close-btn" onClick={() => setPwdSuccess("")}>✕</button>
        </div>
      )}
      {pwdError && (
        <div className="sd-alert-banner sd-alert-banner--error" role="alert">
          <span>⚠ {pwdError}</span>
          <button type="button" className="sd-alert-close-btn" onClick={() => setPwdError("")}>✕</button>
        </div>
      )}

      {/* Overview Card */}
      <ProfileCard student={student} />

      {/* Profile Edit Card */}
      {isEditing && (
        <div className="sd-edit-card">
          <h2 className="sd-edit-card-title">Edit Profile Details</h2>
          <p className="sd-edit-card-sub">
            Update your personal details below. Your email address is linked to your account identity and cannot be edited.
          </p>

          <form onSubmit={handleProfileSubmit} noValidate>
            <div className="sd-form-grid">
              {/* Full Name */}
              <div className="sd-form-group">
                <label htmlFor="student-name-input" className="sd-form-label">
                  Full Name *
                </label>
                <input
                  id="student-name-input"
                  name="name"
                  type="text"
                  className={`sd-form-input ${profileErrors.name ? "sd-form-input--error" : ""}`}
                  value={profileForm.name}
                  onChange={handleProfileChange}
                  placeholder="Enter your full name"
                  disabled={savingProfile}
                  required
                />
                {profileErrors.name && (
                  <span className="sd-field-error">{profileErrors.name}</span>
                )}
              </div>

              {/* Email (Read Only) */}
              <div className="sd-form-group">
                <label htmlFor="student-email-input" className="sd-form-label">
                  Email Address (Identity)
                </label>
                <input
                  id="student-email-input"
                  name="email"
                  type="email"
                  className="sd-form-input"
                  value={student?.email || ""}
                  readOnly
                  disabled
                />
                <span className="sd-field-hint">Primary account identity. Cannot be changed.</span>
              </div>

              {/* Phone */}
              <div className="sd-form-group">
                <label htmlFor="student-phone-input" className="sd-form-label">
                  Phone Number *
                </label>
                <input
                  id="student-phone-input"
                  name="phone"
                  type="tel"
                  className={`sd-form-input ${profileErrors.phone ? "sd-form-input--error" : ""}`}
                  value={profileForm.phone}
                  onChange={handleProfileChange}
                  placeholder="+91 9876543210"
                  disabled={savingProfile}
                  required
                />
                {profileErrors.phone && (
                  <span className="sd-field-error">{profileErrors.phone}</span>
                )}
              </div>

              {/* Gender */}
              <div className="sd-form-group">
                <label htmlFor="student-gender-select" className="sd-form-label">
                  Gender
                </label>
                <select
                  id="student-gender-select"
                  name="gender"
                  className="sd-form-select"
                  value={profileForm.gender}
                  onChange={handleProfileChange}
                  disabled={savingProfile}
                >
                  <option value="">Select gender...</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {/* Qualification */}
              <div className="sd-form-group sd-form-group--full">
                <label htmlFor="student-qual-select" className="sd-form-label">
                  Highest Qualification
                </label>
                <select
                  id="student-qual-select"
                  name="qualification"
                  className="sd-form-select"
                  value={profileForm.qualification}
                  onChange={handleProfileChange}
                  disabled={savingProfile}
                >
                  <option value="">Select highest qualification...</option>
                  {QUALIFICATION_OPTIONS.map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sd-form-actions">
              <button
                type="button"
                className="sd-btn-secondary"
                onClick={handleCancelEdit}
                disabled={savingProfile}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sd-btn-primary"
                disabled={savingProfile}
              >
                {savingProfile ? "Saving Profile..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Password Change Card */}
      {showPasswordSection && (
        <div className="sd-edit-card">
          <h2 className="sd-edit-card-title">Change Account Password</h2>
          <p className="sd-edit-card-sub">
            To update your password, enter your current password followed by your desired new password.
          </p>

          <form onSubmit={handlePwdSubmit} noValidate>
            <div className="sd-form-grid">
              {/* Current Password */}
              <div className="sd-form-group sd-form-group--full">
                <label htmlFor="pwd-current-input" className="sd-form-label">
                  Current Password *
                </label>
                <div className="sd-input-with-action">
                  <input
                    id="pwd-current-input"
                    name="currentPassword"
                    type={showCurrentPwd ? "text" : "password"}
                    className={`sd-form-input ${pwdErrors.currentPassword ? "sd-form-input--error" : ""}`}
                    value={pwdForm.currentPassword}
                    onChange={handlePwdChange}
                    placeholder="Enter current password"
                    disabled={savingPwd}
                    required
                  />
                  <button
                    type="button"
                    className="sd-input-action-btn"
                    onClick={() => setShowCurrentPwd((prev) => !prev)}
                    title={showCurrentPwd ? "Hide password" : "Show password"}
                  >
                    {showCurrentPwd ? "Hide" : "Show"}
                  </button>
                </div>
                {pwdErrors.currentPassword && (
                  <span className="sd-field-error">{pwdErrors.currentPassword}</span>
                )}
              </div>

              {/* New Password */}
              <div className="sd-form-group">
                <label htmlFor="pwd-new-input" className="sd-form-label">
                  New Password * (min 6 characters)
                </label>
                <div className="sd-input-with-action">
                  <input
                    id="pwd-new-input"
                    name="newPassword"
                    type={showNewPwd ? "text" : "password"}
                    className={`sd-form-input ${pwdErrors.newPassword ? "sd-form-input--error" : ""}`}
                    value={pwdForm.newPassword}
                    onChange={handlePwdChange}
                    placeholder="Enter new password"
                    disabled={savingPwd}
                    required
                  />
                  <button
                    type="button"
                    className="sd-input-action-btn"
                    onClick={() => setShowNewPwd((prev) => !prev)}
                    title={showNewPwd ? "Hide password" : "Show password"}
                  >
                    {showNewPwd ? "Hide" : "Show"}
                  </button>
                </div>
                {pwdErrors.newPassword && (
                  <span className="sd-field-error">{pwdErrors.newPassword}</span>
                )}
              </div>

              {/* Confirm New Password */}
              <div className="sd-form-group">
                <label htmlFor="pwd-confirm-input" className="sd-form-label">
                  Confirm New Password *
                </label>
                <div className="sd-input-with-action">
                  <input
                    id="pwd-confirm-input"
                    name="confirmPassword"
                    type={showConfirmPwd ? "text" : "password"}
                    className={`sd-form-input ${pwdErrors.confirmPassword ? "sd-form-input--error" : ""}`}
                    value={pwdForm.confirmPassword}
                    onChange={handlePwdChange}
                    placeholder="Confirm new password"
                    disabled={savingPwd}
                    required
                  />
                  <button
                    type="button"
                    className="sd-input-action-btn"
                    onClick={() => setShowConfirmPwd((prev) => !prev)}
                    title={showConfirmPwd ? "Hide password" : "Show password"}
                  >
                    {showConfirmPwd ? "Hide" : "Show"}
                  </button>
                </div>
                {pwdErrors.confirmPassword && (
                  <span className="sd-field-error">{pwdErrors.confirmPassword}</span>
                )}
              </div>
            </div>

            <div className="sd-form-actions">
              <button
                type="button"
                className="sd-btn-secondary"
                onClick={() => {
                  setShowPasswordSection(false);
                  setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                  setPwdErrors({});
                  setPwdError("");
                }}
                disabled={savingPwd}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sd-btn-primary"
                disabled={savingPwd}
              >
                {savingPwd ? "Updating Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ── Generic empty section ── */
function EmptySection({ icon, title, body, actionLabel, actionHref }) {
  return (
    <>
      <div className="sd-welcome">
        <h1 className="sd-welcome-greeting">{title}</h1>
        <p className="sd-welcome-sub">{body}</p>
      </div>
      <div className="sd-empty">
        <div className="sd-empty-icon">{Icon[icon]}</div>
        <p className="sd-empty-title">{title}</p>
        <p className="sd-empty-body">{body}</p>
        {actionLabel && actionHref && (
          <Link to={actionHref} className="sd-empty-action">
            {actionLabel} {Icon.arrow}
          </Link>
        )}
      </div>
    </>
  );
}

/* ── Enrolled Courses Section (Phase 9) ── */
function EnrolledCoursesSection({ enrollments, loading, error, onRefresh }) {
  if (loading && enrollments.length === 0) {
    return (
      <div className="sd-apps-loading" aria-live="polite">
        <div className="inst-spinner" role="status" aria-label="Loading your enrollments..." />
        <p>Fetching your enrolled courses...</p>
      </div>
    );
  }

  if (error && enrollments.length === 0) {
    return (
      <div className="sd-apps-error" role="alert">
        <h2 className="sd-apps-error-title">Unable to Load Enrolled Courses</h2>
        <p className="sd-apps-error-desc">{error}</p>
        <button type="button" className="sd-retry-btn" onClick={onRefresh}>
          Try Again
        </button>
      </div>
    );
  }

  if (enrollments.length === 0) {
    return (
      <EmptySection
        icon="enrolled"
        title="No Enrolled Courses Yet"
        body="You haven't enrolled in any online courses yet. Browse our catalogue of verified programs to enroll and reserve your seat."
        actionLabel="Browse Available Courses"
        actionHref="/courses"
      />
    );
  }

  return (
    <>
      <div className="sd-welcome" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 className="sd-welcome-greeting">
            My Enrolled <span>Courses</span>
          </h1>
          <p className="sd-welcome-sub">
            Your verified course enrollments, active admission seats, and learning programs.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="button" onClick={onRefresh} className="sd-empty-action" style={{ marginTop: 0 }}>
            Refresh
          </button>
          <Link to="/courses" className="sd-btn-primary" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
            + Explore More Courses
          </Link>
        </div>
      </div>

      <div className="sd-apps-list">
        {enrollments.map((enr) => {
          const course = enr.course || {};
          const inst = enr.institute || {};
          const txn = enr.transaction || {};

          return (
            <div key={enr._id} className="sd-app-card" style={{ borderLeft: "4px solid #16a34a" }}>
              <div className="sd-app-card-head">
                <div>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#16a34a", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Verified Admission Seat
                  </span>
                  <h3 className="sd-app-inst-title" style={{ marginTop: "0.2rem" }}>
                    {course._id ? (
                      <Link to={`/courses/${course._id}`}>{course.title || enr.courseTitle}</Link>
                    ) : (
                      enr.courseTitle || "Enrolled Course"
                    )}
                  </h3>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", marginTop: "0.15rem" }}>
                    Offered by <strong>{inst.name || enr.instituteName}</strong> {inst.location && `• 📍 ${inst.location}`}
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span className="sd-app-status-badge sd-app-status-badge--accepted" style={{ background: "#dcfce7", color: "#15803d" }}>
                    ✓ Confirmed Active
                  </span>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.35rem", fontFamily: "monospace" }}>
                    {enr.enrollmentId}
                  </div>
                </div>
              </div>

              <div className="sd-app-details-grid" style={{ marginTop: "1rem" }}>
                <div className="sd-app-detail-item">
                  Tuition Paid:
                  <strong style={{ color: "#1e40af", fontSize: "1.05rem" }}>
                    ₹{Number(enr.amount || 0).toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="sd-app-detail-item">
                  Enrollment Date:
                  <strong>{formatDate(enr.enrollmentDate || enr.createdAt)}</strong>
                </div>

                <div className="sd-app-detail-item">
                  Payment Status:
                  <strong style={{ color: "#16a34a" }}>
                    ✓ Paid via Razorpay
                  </strong>
                </div>

                <div className="sd-app-detail-item">
                  Mode &amp; Duration:
                  <strong>{course.mode || "Online"} {course.duration ? `• ${course.duration}` : ""}</strong>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1.25rem", paddingTop: "0.75rem", borderTop: "1px solid #f1f5f9", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                  Transaction Ref: <code style={{ color: "#334155" }}>{enr.paymentId || txn.transactionId || "Confirmed"}</code>
                </div>
                {course._id && (
                  <Link
                    to={`/courses/${course._id}`}
                    style={{ background: "#2563eb", color: "#ffffff", padding: "0.45rem 1rem", borderRadius: "6px", fontSize: "0.825rem", fontWeight: 700, textDecoration: "none" }}
                  >
                    View Program Details &rarr;
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ── Payment History Section (Phase 9) ── */
function PaymentHistorySection({ payments, loading, error, onRefresh }) {
  if (loading && payments.length === 0) {
    return (
      <div className="sd-apps-loading" aria-live="polite">
        <div className="inst-spinner" role="status" aria-label="Loading your payment history..." />
        <p>Fetching your transaction ledger...</p>
      </div>
    );
  }

  if (error && payments.length === 0) {
    return (
      <div className="sd-apps-error" role="alert">
        <h2 className="sd-apps-error-title">Unable to Load Payment History</h2>
        <p className="sd-apps-error-desc">{error}</p>
        <button type="button" className="sd-retry-btn" onClick={onRefresh}>
          Try Again
        </button>
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <EmptySection
        icon="creditCard"
        title="No Payment History"
        body="You haven't made any course purchases or admission fee payments yet. When you enroll in courses, your receipts will be tracked here."
        actionLabel="Browse Available Courses"
        actionHref="/courses"
      />
    );
  }

  return (
    <>
      <div className="sd-welcome" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 className="sd-welcome-greeting">
            Payment <span>History</span>
          </h1>
          <p className="sd-welcome-sub">
            Verified financial receipts for course enrollments and admission payments.
          </p>
        </div>
        <button type="button" onClick={onRefresh} className="sd-empty-action" style={{ marginTop: 0 }}>
          Refresh Ledger
        </button>
      </div>

      <div className="sd-apps-list">
        {payments.map((p) => {
          const status = p.status || "pending";
          const isCompleted = status === "completed" || status === "successful";

          return (
            <div key={p._id} className="sd-app-card">
              <div className="sd-app-card-head">
                <div>
                  <h3 className="sd-app-inst-title" style={{ fontSize: "1.05rem" }}>
                    {p.courseTitle || p.purpose || "Course Tuition"}
                  </h3>
                  <div style={{ fontSize: "0.825rem", color: "#64748b", marginTop: "0.15rem" }}>
                    Paid to <strong>{p.institute?.name || p.instituteName || "EduFind Partner Institute"}</strong>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span
                    className="sd-app-status-badge"
                    style={{
                      background: isCompleted ? "#dcfce7" : status === "failed" ? "#fee2e2" : status === "refunded" ? "#f3e8ff" : "#fef3c7",
                      color: isCompleted ? "#166534" : status === "failed" ? "#991b1b" : status === "refunded" ? "#7e22ce" : "#92400e",
                    }}
                  >
                    {isCompleted ? "✓ Successful" : status === "refunded" ? "Refunded" : status === "failed" ? "Failed" : "Pending"}
                  </span>
                  <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0f172a", marginTop: "0.35rem" }}>
                    ₹{Number(p.amount || 0).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="sd-app-details-grid" style={{ marginTop: "1rem" }}>
                <div className="sd-app-detail-item">
                  Transaction ID:
                  <strong style={{ fontFamily: "monospace", fontSize: "0.825rem" }}>
                    {p.transactionId || "—"}
                  </strong>
                </div>

                <div className="sd-app-detail-item">
                  Order ID:
                  <strong style={{ fontFamily: "monospace", fontSize: "0.825rem" }}>
                    {p.orderId || "—"}
                  </strong>
                </div>

                <div className="sd-app-detail-item">
                  Gateway &amp; Method:
                  <strong>{p.paymentGateway || "Razorpay"} ({p.paymentMethod || "UPI / Card"})</strong>
                </div>

                <div className="sd-app-detail-item">
                  Transaction Date:
                  <strong>{new Date(p.createdAt).toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export default StudentDashboard;
