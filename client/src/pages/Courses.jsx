import { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import "../styles/Institutes.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const CATEGORIES = [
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

const LEVELS = ["All Levels", "Beginner", "Intermediate", "Advanced"];
const MODES = ["Online", "Offline", "Hybrid"];

function formatFees(fees) {
  if (fees == null || fees === "") return "Contact for fees";
  const num = Number(fees);
  if (isNaN(num)) return String(fees);
  if (num === 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [selectedMode, setSelectedMode] = useState("");

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (selectedCategory && selectedCategory !== "all") params.append("category", selectedCategory);
      if (selectedLevel && selectedLevel !== "all") params.append("level", selectedLevel);
      if (selectedMode && selectedMode !== "all") params.append("mode", selectedMode);

      const res = await fetch(`${API_BASE}/api/courses?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Failed to fetch programs (${res.status})`);
      }
      setCourses(Array.isArray(data.courses) ? data.courses : []);
    } catch (err) {
      setError(err.message || "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, selectedLevel, selectedMode]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleClearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setSelectedLevel("");
    setSelectedMode("");
  };

  const hasActiveFilters = Boolean(search || selectedCategory || selectedLevel || selectedMode);

  return (
    <div className="inst-page">
      {/* Hero */}
      <div className="inst-hero">
        <div className="inst-hero-inner">
          <span className="inst-hero-badge">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor">
              <rect x="1.5" y="2" width="13" height="9" rx="1.5" strokeWidth="1.5" />
              <path d="M6 14h4M8 11v3" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Training &amp; Degree Programs
          </span>
          <h1 className="inst-hero-title">
            Explore <span>Courses &amp; Certifications</span>
          </h1>
          <p className="inst-hero-sub">
            Discover accredited training tracks, industry-ready certifications, and university courses offered by top partner institutes.
          </p>
        </div>
      </div>

      <div className="inst-container">
        {/* Search & Filter Toolbar */}
        <div className="inst-toolbar" role="search" aria-label="Course search filters">
          <div className="inst-search-wrap">
            <span className="inst-search-icon">🔍</span>
            <input
              type="search"
              className="inst-search"
              placeholder="Search by course title or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search courses"
            />
          </div>

          {/* Category Filter */}
          <select
            className="inst-filter-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Level Filter */}
          <select
            className="inst-filter-select"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            aria-label="Filter by level"
          >
            <option value="">All Levels</option>
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          {/* Mode Filter */}
          <select
            className="inst-filter-select"
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            aria-label="Filter by mode"
          >
            <option value="">All Modes</option>
            {MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="inst-clear-btn"
              onClick={handleClearFilters}
            >
              Clear
            </button>
          )}
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div className="inst-grid" aria-live="polite" aria-busy="true" aria-label="Loading available courses">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="inst-skeleton-card">
                <div className="inst-skeleton-img" style={{ height: "9rem" }} />
                <div className="inst-skeleton-body">
                  <div className="inst-skeleton-line" style={{ height: "1.25rem", width: "75%" }} />
                  <div className="inst-skeleton-line" style={{ height: "0.85rem", width: "50%" }} />
                  <div className="inst-skeleton-line" style={{ height: "0.85rem", width: "90%", marginTop: "0.5rem" }} />
                  <div className="inst-skeleton-line" style={{ height: "0.85rem", width: "70%" }} />
                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}>
                    <div className="inst-skeleton-line" style={{ height: "2.2rem", flex: 1, borderRadius: "0.5rem" }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="inst-error" role="alert">
            <p className="inst-error-title">Could not load courses</p>
            <p className="inst-error-body">{error}</p>
            <button type="button" className="inst-retry-btn" onClick={fetchCourses}>
              Retry
            </button>
          </div>
        )}

        {/* Results */}
        {!loading && !error && (
          <>
            <div className="inst-results-bar">
              <p className="inst-results-count">
                Showing <strong>{courses.length}</strong> {courses.length === 1 ? "course" : "courses"}
              </p>
            </div>

            {courses.length === 0 ? (
              <div className="inst-empty">
                <p className="inst-empty-title">No courses match your criteria</p>
                <p className="inst-empty-body">Try clearing your search term or adjusting filters.</p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="inst-retry-btn"
                    onClick={handleClearFilters}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="inst-grid">
                {courses.map((c) => {
                  const inst = c.institute || {};
                  return (
                    <article key={c._id} className="inst-card">
                      {c.image ? (
                        <div className="course-card-img-wrap">
                          <img
                            src={c.image.startsWith("http") ? c.image : `${API_BASE}/${c.image.replace(/^\//, "")}`}
                            alt={c.title}
                            className="course-card-img"
                            onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
                          />
                        </div>
                      ) : null}
                      <div className="inst-card-body" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", flexWrap: "wrap" }}>
                          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                            <span className="inst-course-pill" style={{ backgroundColor: "#e0f2fe", color: "#0369a1", fontWeight: 700 }}>
                              {c.category || "General"}
                            </span>
                            <span className="inst-course-pill" style={{ backgroundColor: "#f1f5f9", color: "#475569", fontWeight: 600 }}>
                              {c.level || "All Levels"}
                            </span>
                            <span className="inst-course-pill" style={{ backgroundColor: "#fef3c7", color: "#92400e", fontWeight: 600 }}>
                              {c.mode || "Offline"}
                            </span>
                          </div>

                          {inst.isVerified && (
                            <span style={{ fontSize: "0.75rem", color: "#15803d", fontWeight: 700 }}>
                              ✓ Verified Partner
                            </span>
                          )}
                        </div>

                        <h2 className="inst-card-name" style={{ marginTop: "0.75rem", fontSize: "1.2rem" }}>
                          <Link to={`/courses/${c._id}`} style={{ color: "inherit", textDecoration: "none" }}>
                            {c.title}
                          </Link>
                        </h2>

                        <p style={{ margin: "0.25rem 0 0.5rem", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                          Offered by:{" "}
                          {inst._id ? (
                            <Link to={`/institutes/${inst._id}`} style={{ fontWeight: 700, color: "var(--color-secondary)" }}>
                              {inst.name}
                            </Link>
                          ) : (
                            <strong style={{ color: "var(--color-primary)" }}>{inst.name || "Partner Institute"}</strong>
                          )}
                        </p>

                        {c.description && (
                          <p style={{ margin: "0 0 0.75rem", fontSize: "0.85rem", color: "#64748b", lineHeight: "1.4", overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                            {c.description}
                          </p>
                        )}

                        <div className="inst-card-meta" style={{ marginTop: "auto", paddingTop: "0.75rem", borderTop: "1px solid #f1f5f9" }}>
                          <span className="inst-meta-item">
                            📍 <strong>{inst.location || "Campus"}</strong>
                          </span>
                          <span className="inst-meta-item">
                            ⏱️ <strong>{c.duration || "Flexible"}</strong>
                          </span>
                          <span className="inst-meta-item">
                            💰 <strong>{formatFees(c.fees)}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="inst-card-footer" style={{ display: "flex", gap: "0.5rem" }}>
                        <Link
                          to={`/courses/${c._id}`}
                          className="inst-view-btn"
                          style={{ flex: 1, textAlign: "center" }}
                        >
                          View Program &amp; Apply →
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
