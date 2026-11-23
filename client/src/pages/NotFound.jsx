import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="nf-page">
      <div className="nf-card anim-scale-in">
        <div className="nf-icon">
          <svg
            style={{ width: "2.5rem", height: "2.5rem" }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        <span className="nf-badge">404 Error</span>

        <h1 className="nf-title">Page Not Found</h1>

        <p className="nf-desc">
          Sorry, the page you are looking for does not exist, has been moved, or is temporarily unavailable.
        </p>

        <div className="nf-actions">
          <Link to="/" className="nf-btn-primary">
            ← Back to Home
          </Link>

          <Link to="/institutes" className="nf-btn-secondary">
            Explore Institutes
          </Link>
        </div>
      </div>
    </div>
  );
}
