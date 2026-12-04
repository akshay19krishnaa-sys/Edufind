import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { InstituteWorkspaceProvider } from "../context/InstituteWorkspaceContext";
import { useInstituteWorkspace } from "../context/useInstituteWorkspace";
import "../styles/InstituteWorkspace.css";

const NAV_GROUPS = [
  {
    title: "Workspace",
    items: [
      {
        path: "/institute/dashboard",
        label: "Overview",
        matchPaths: ["/institute/dashboard", "/institute/overview"],
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="9" rx="1.5" />
            <rect x="14" y="3" width="7" height="5" rx="1.5" />
            <rect x="14" y="12" width="7" height="9" rx="1.5" />
            <rect x="3" y="16" width="7" height="5" rx="1.5" />
          </svg>
        ),
      },
      {
        path: "/institute/courses",
        label: "Course Management",
        badgeKey: "courses",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        ),
      },
      {
        path: "/institute/applications",
        label: "Applications",
        badgeKey: "pendingApps",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "Students & Finance",
    items: [
      {
        path: "/institute/students",
        label: "Students & Enrollments",
        badgeKey: "enrollments",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        ),
      },
      {
        path: "/institute/payments",
        label: "Payments & Revenue",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
        ),
      },
      {
        path: "/institute/reviews",
        label: "Reviews & Feedback",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "Organization",
    items: [
      {
        path: "/institute/profile",
        label: "Institute Profile",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21h18" />
            <path d="M5 21V7l8-4v18" />
            <path d="M19 21V11l-6-4" />
          </svg>
        ),
      },
      {
        path: "/institute/settings",
        label: "Settings",
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        ),
      },
    ],
  },
];

const PAGE_TITLES = {
  "/institute/dashboard": "Overview",
  "/institute/overview": "Overview",
  "/institute/courses": "Course Management",
  "/institute/applications": "Applications",
  "/institute/students": "Students & Enrollments",
  "/institute/payments": "Payments & Revenue",
  "/institute/reviews": "Reviews & Feedback",
  "/institute/profile": "Institute Profile",
  "/institute/settings": "Settings",
};

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "IN";
}

function InstituteLayoutShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { institute, courses, applications, enrollments, logout, API_BASE } = useInstituteWorkspace();
  const location = useLocation();
  const navigate = useNavigate();

  const pendingApps = applications.filter((a) => a.status === "pending").length;
  const badges = {
    pendingApps,
    courses: courses.length,
    enrollments: enrollments.length,
  };

  const currentTitle = PAGE_TITLES[location.pathname] || "Institute Workspace";
  const instId = institute?._id || institute?.id;
  const initials = getInitials(institute?.name || "Institute");
  const rawLogo = institute?.logo || institute?.image;
  const logoUrl = rawLogo
    ? rawLogo.startsWith("http")
      ? rawLogo
      : `${API_BASE}/${rawLogo.replace(/^\//, "")}`
    : "";

  const handleLogout = () => {
    logout();
    navigate("/institute/login", { replace: true });
  };

  return (
    <div className="iw-shell">
      {sidebarOpen && (
        <div
          className="iw-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`iw-sidebar ${sidebarOpen ? "iw-sidebar--open" : ""}`}>
        <div className="iw-sidebar-brand">
          <Link to="/" className="iw-brand-link" onClick={() => setSidebarOpen(false)}>
            <img src="/logo.png" alt="EduFind" className="iw-brand-logo" />
            <span className="iw-brand-badge">Partner</span>
          </Link>
          <button
            type="button"
            className="iw-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>

        <div className="iw-institute-chip">
          <div className="iw-institute-avatar">
            {logoUrl ? <img src={logoUrl} alt={institute?.name} /> : <span>{initials}</span>}
          </div>
          <div className="iw-institute-meta">
            <div className="iw-institute-name">{institute?.name || "Partner Institute"}</div>
            <div className={`iw-verify-pill ${institute?.isVerified ? "is-verified" : "is-pending"}`}>
              <span className="iw-verify-dot" />
              {institute?.isVerified ? "Verified Partner" : "Pending Verification"}
            </div>
          </div>
        </div>

        <nav className="iw-nav" aria-label="Institute Workspace Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="iw-nav-group">
              <p className="iw-nav-group-label">{group.title}</p>
              <div className="iw-nav-items">
                {group.items.map((item) => {
                  const isCustomActive = item.matchPaths
                    ? item.matchPaths.includes(location.pathname)
                    : location.pathname === item.path;
                  const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={`iw-nav-link ${isCustomActive ? "is-active" : ""}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="iw-nav-icon">{item.icon}</span>
                      <span className="iw-nav-label">{item.label}</span>
                      {badgeCount > 0 && (
                        <span className={`iw-nav-badge ${item.badgeKey === "pendingApps" ? "is-highlight" : ""}`}>
                          {badgeCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="iw-sidebar-footer">
          {instId && (
            <Link to={`/institutes/${instId}`} className="iw-footer-link" target="_blank" rel="noreferrer">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              View Public Page
            </Link>
          )}
          <button type="button" className="iw-logout-btn" onClick={handleLogout}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign Out
          </button>
        </div>
      </aside>

      <div className="iw-main">
        <header className="iw-topbar">
          <div className="iw-topbar-left">
            <button
              type="button"
              className="iw-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="iw-breadcrumb">
              <span className="iw-breadcrumb-root">Institute Workspace</span>
              <span className="iw-breadcrumb-sep">/</span>
              <span className="iw-breadcrumb-current">{currentTitle}</span>
            </div>
          </div>

          <div className="iw-topbar-right">
            <Link to="/institute/courses" className="iw-topbar-btn iw-topbar-btn--subtle">
              Manage Courses
            </Link>
            <Link to="/institute/applications" className="iw-topbar-btn iw-topbar-btn--primary">
              Review Applications
              {pendingApps > 0 && <span className="iw-topbar-pill">{pendingApps}</span>}
            </Link>
          </div>
        </header>

        <main className="iw-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function InstituteLayout() {
  return (
    <InstituteWorkspaceProvider>
      <InstituteLayoutShell />
    </InstituteWorkspaceProvider>
  );
}
