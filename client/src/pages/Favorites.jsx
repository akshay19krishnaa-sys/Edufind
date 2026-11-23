import { Link } from "react-router-dom";
import { useFavorites } from "../context/FavoritesContext";
import { useAuth } from "../context/AuthContext";
import "../styles/Institutes.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatFees(fees) {
  if (fees == null || fees === "") return null;
  const num = Number(fees);
  if (isNaN(num)) return String(fees);
  if (num === 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

function nameInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function Favorites() {
  const { favoritesList, loading, error, toggleFavorite, actionPendingId, refreshFavorites } = useFavorites();
  const { isAuthenticated, student } = useAuth();

  if (!isAuthenticated || !student) {
    return (
      <div className="inst-page">
        <div className="inst-container" style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
          <div className="inst-empty anim-scale-in" style={{ maxWidth: "30rem", margin: "0 auto", padding: "3rem 2rem", background: "var(--color-white)", borderRadius: "var(--radius-xl)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)" }}>
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🔒</div>
            <h2 className="inst-empty-title" style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--color-primary)" }}>Sign In Required</h2>
            <p className="inst-empty-desc" style={{ color: "var(--color-text-muted)", fontSize: "0.95rem", lineHeight: "1.6", margin: "0.5rem 0 1.5rem" }}>
              Please sign in with a student account to view and manage your shortlisted institutes.
            </p>
            <Link
              to="/login"
              state={{ returnUrl: "/favorites" }}
              className="inst-view-btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0.75rem 1.75rem",
                borderRadius: "var(--radius-md)",
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              Sign In to Your Account →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="inst-page">
      {/* Hero */}
      <div className="inst-hero">
        <div className="inst-hero-inner">
          <span className="inst-hero-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#e11d48" stroke="#e11d48" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            Personal Shortlist
          </span>
          <h1 className="inst-hero-title">
            Saved <span>Favorites</span>
          </h1>
          <p className="inst-hero-sub">
            Review and manage the institutes and colleges you've shortlisted for your higher education.
          </p>
        </div>
      </div>

      <div className="inst-container">
        {/* Toolbar Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700, color: "#1e293b" }}>
              My Shortlisted Institutes ({favoritesList.length})
            </h2>
            <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "#64748b" }}>
              Saved to your account and accessible across devices.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={refreshFavorites}
              className="inst-clear-btn"
              style={{ fontSize: "0.85rem", padding: "0.45rem 0.85rem", border: "1px solid #cbd5e1" }}
            >
              ↻ Refresh
            </button>
            <Link
              to="/institutes"
              className="inst-clear-btn"
              style={{
                fontSize: "0.85rem",
                padding: "0.45rem 1rem",
                background: "#086d7d",
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: "6px",
                fontWeight: 600,
              }}
            >
              + Browse More Institutes
            </Link>
          </div>
        </div>

        {/* Loading State */}
        {loading && favoritesList.length === 0 ? (
          <div className="inst-grid" aria-live="polite" aria-busy="true">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="inst-skeleton-card">
                <div className="inst-skeleton-img" />
                <div className="inst-skeleton-body">
                  <div className="inst-skeleton-line" style={{ height: "1.25rem", width: "70%" }} />
                  <div className="inst-skeleton-line" style={{ height: "0.85rem", width: "45%" }} />
                  <div className="inst-skeleton-line" style={{ height: "0.85rem", width: "90%", marginTop: "0.5rem" }} />
                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}>
                    <div className="inst-skeleton-line" style={{ height: "2.2rem", flex: 1, borderRadius: "0.5rem" }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="inst-error" role="alert">
            <p className="inst-error-title">Unable to Load Favorites</p>
            <p className="inst-error-body">{error}</p>
            <button type="button" className="inst-retry-btn" onClick={refreshFavorites}>
              Try Again
            </button>
          </div>
        ) : favoritesList.length === 0 ? (
          <div className="inst-empty">
            <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>♡</div>
            <h2 className="inst-empty-title">No Favorites Saved Yet</h2>
            <p className="inst-empty-desc">
              You haven't saved any institutes yet. Click the heart icon on any institute card in Explore Institutes or on the institute detail page to save it here.
            </p>
            <Link
              to="/institutes"
              className="inst-clear-btn"
              style={{
                display: "inline-block",
                padding: "0.75rem 1.75rem",
                background: "#086d7d",
                color: "#ffffff",
                borderRadius: "8px",
                textDecoration: "none",
                fontWeight: 700,
                marginTop: "1rem",
              }}
            >
              Explore Institutes
            </Link>
          </div>
        ) : (
          <div className="inst-grid">
            {favoritesList.map((inst) => {
              const {
                _id,
                name,
                description,
                location,
                courses = [],
                fees,
                duration,
                image,
                isVerified,
              } = inst;

              const displayCourses = Array.isArray(courses) ? courses.slice(0, 3) : [];
              const extraCount = Array.isArray(courses) ? courses.length - displayCourses.length : 0;
              const feesLabel = formatFees(fees);
              const initials = nameInitials(name);
              const rawImg = inst.logo || inst.coverImage || image;
              const imgSrc = rawImg
                ? rawImg.startsWith("http")
                  ? rawImg
                  : `${API_BASE}/${rawImg.replace(/^\//, "")}`
                : null;

              const isPending = actionPendingId === _id;

              return (
                <article key={_id} className="inst-card" aria-label={name}>
                  {/* Card Image */}
                  <div className="inst-card-img-wrap">
                    <button
                      type="button"
                      className="inst-fav-btn inst-fav-btn--active"
                      onClick={() => toggleFavorite(_id)}
                      disabled={isPending}
                      title="Remove from favorites"
                      aria-label={`Remove ${name} from favorites`}
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="#e11d48" stroke="#e11d48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
                      {initials}
                    </div>
                    {isVerified && (
                      <span className="inst-verified-badge">✓ Verified</span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="inst-card-body">
                    <h2 className="inst-card-name">
                      <Link to={`/institutes/${_id}`} style={{ color: "inherit", textDecoration: "none" }}>
                        {name}
                      </Link>
                    </h2>

                    {location && (
                      <span className="inst-card-location">📍 {location}</span>
                    )}

                    {description && (
                      <p className="inst-card-desc">{description}</p>
                    )}

                    {displayCourses.length > 0 && (
                      <div className="inst-courses-wrap">
                        {displayCourses.map((c) => (
                          <span key={c} className="inst-course-pill">
                            {c}
                          </span>
                        ))}
                        {extraCount > 0 && (
                          <span className="inst-course-pill inst-course-pill--more">
                            +{extraCount} more
                          </span>
                        )}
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

                  {/* Footer */}
                  <div className="inst-card-footer" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <button
                      type="button"
                      className="fav-card-remove-btn"
                      onClick={() => toggleFavorite(_id)}
                      disabled={isPending}
                    >
                      ✕ Remove
                    </button>

                    <Link
                      to={`/institutes/${_id}`}
                      className="inst-view-btn"
                    >
                      View Details &rarr;
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

