import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getCompareList,
  addToCompare,
  removeFromCompare,
  clearCompare,
  MAX_COMPARE,
} from "../utils/compareStorage";
import "../styles/Compare.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatFees(val) {
  if (val == null || val === "") return "Contact for fees";
  const num = Number(val);
  if (isNaN(num)) return String(val);
  if (num === 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function CompareInstitutes() {
  const navigate = useNavigate();
  const [compareIds, setCompareIds] = useState(getCompareList);
  const [allInstitutes, setAllInstitutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState("");

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 3500);
  };

  // Sync state with storage events
  useEffect(() => {
    const handleSync = () => {
      setCompareIds(getCompareList());
    };
    window.addEventListener("edufind:compare-updated", handleSync);
    return () => window.removeEventListener("edufind:compare-updated", handleSync);
  }, []);

  // Fetch full institutes list
  const fetchInstitutes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/institutes`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Failed to fetch institutes (${res.status})`);
      }
      setAllInstitutes(Array.isArray(data.institutes) ? data.institutes : []);
    } catch (err) {
      setError(err.message || "Failed to load institutes for comparison");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInstitutes();
  }, [fetchInstitutes]);

  const handleSelectToAdd = (e) => {
    const id = e.target.value;
    if (!id) return;
    const res = addToCompare(id);
    if (!res.success) {
      showNotification(res.message);
    } else {
      showNotification("Institute added to comparison");
    }
    e.target.value = "";
  };

  const handleRemove = (id) => {
    removeFromCompare(id);
    showNotification("Institute removed from comparison");
  };

  const handleClearAll = () => {
    clearCompare();
    showNotification("Comparison list cleared");
  };

  // Resolve compared institute objects
  const comparedInstitutes = compareIds
    .map((id) => allInstitutes.find((inst) => inst._id === id))
    .filter(Boolean);

  // Available options for adding
  const availableToAdd = allInstitutes.filter((inst) => !compareIds.includes(inst._id));

  return (
    <div className="cmp-page">
      {/* Hero Header */}
      <div className="cmp-hero">
        <div className="cmp-hero-inner">
          <span className="cmp-hero-badge">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor">
              <rect x="1.5" y="3" width="5" height="10" rx="1" strokeWidth="1.5" />
              <rect x="9.5" y="3" width="5" height="10" rx="1" strokeWidth="1.5" />
              <path d="M7 8h2" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Side-by-Side Comparison
          </span>
          <h1 className="cmp-hero-title">
            Compare <span>Institutes</span>
          </h1>
          <p className="cmp-hero-sub">
            Review fees, durations, offered courses, and verification credentials side-by-side to make the right educational choice.
          </p>
        </div>
      </div>

      <div className="cmp-container">
        {/* Controls Bar */}
        <div className="cmp-controls">
          <div className="cmp-selector-group">
            <label htmlFor="compare-select" className="cmp-selector-label">
              Add to Compare ({compareIds.length}/{MAX_COMPARE}):
            </label>
            <select
              id="compare-select"
              className="cmp-select"
              onChange={handleSelectToAdd}
              disabled={compareIds.length >= MAX_COMPARE}
              defaultValue=""
            >
              <option value="" disabled>
                {compareIds.length >= MAX_COMPARE
                  ? `Maximum ${MAX_COMPARE} institutes reached`
                  : "+ Select an institute to compare..."}
              </option>
              {availableToAdd.map((inst) => (
                <option key={inst._id} value={inst._id}>
                  {inst.name} ({inst.location || "Campus"})
                </option>
              ))}
            </select>
          </div>

          <div className="cmp-actions">
            {compareIds.length > 0 && (
              <button
                type="button"
                className="cmp-btn-clear"
                onClick={handleClearAll}
                title="Remove all selected institutes"
              >
                Clear All
              </button>
            )}
            <Link to="/institutes" className="cmp-btn-explore">
              Explore All Institutes →
            </Link>
          </div>
        </div>

        {/* Dynamic Notification */}
        {notification && (
          <div className="cmp-tip-banner" role="status">
            <span>ℹ️ {notification}</span>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="cmp-loading-state">
            <div className="cmp-spinner" />
            <p>Loading comparison data...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="cmp-empty cmp-empty--error">
            <h3>Unable to load institutes</h3>
            <p>{error}</p>
            <button
              type="button"
              className="cmp-btn-apply"
              style={{ width: "auto", display: "inline-block", padding: "0.6rem 1.5rem" }}
              onClick={fetchInstitutes}
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && comparedInstitutes.length === 0 && (
          <div className="cmp-empty">
            <div className="cmp-empty-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <rect x="2" y="4" width="8" height="16" rx="2" strokeWidth="1.8" />
                <rect x="14" y="4" width="8" height="16" rx="2" strokeWidth="1.8" />
                <path d="M10 12h4" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <h2 className="cmp-empty-title">No Institutes in Comparison</h2>
            <p className="cmp-empty-desc">
              Select up to 3 institutes to compare their fees, training programs, locations, and verification status side-by-side.
            </p>
            <Link
              to="/institutes"
              className="cmp-btn-apply"
              style={{ display: "inline-flex", width: "auto", padding: "0.85rem 2.2rem" }}
            >
              Browse Institutes to Compare →
            </Link>
          </div>
        )}

        {/* Single Selection Guidance */}
        {!loading && !error && comparedInstitutes.length === 1 && (
          <div className="cmp-tip-banner cmp-tip-banner--info">
            <span>
              💡 <strong>1 institute selected:</strong> Add at least 1 more institute using the dropdown above or from the{" "}
              <Link to="/institutes" className="cmp-tip-link">
                Explore page
              </Link>{" "}
              to unlock full side-by-side comparison!
            </span>
          </div>
        )}

        {/* Side-by-Side Comparison Matrix Table */}
        {!loading && !error && comparedInstitutes.length > 0 && (
          <div className={`cmp-matrix-wrapper ${comparedInstitutes.length === 1 ? "cmp-matrix-wrapper--single" : ""}`}>
            <div className="cmp-matrix-scroll">
              <table className="cmp-matrix-table" aria-label="Institutes comparison table">
                <thead>
                  <tr className="cmp-tr-header">
                    <th className="cmp-cell-label cmp-header-label">
                      <span className="cmp-feature-title">Feature / Spec</span>
                      <span className="cmp-feature-count">Comparing {comparedInstitutes.length} of {MAX_COMPARE}</span>
                    </th>
                    {comparedInstitutes.map((inst) => {
                      const av = getInitials(inst.name);
                      const rawImg = inst.logo || inst.coverImage || inst.image;
                      const imgSrc = rawImg
                        ? rawImg.startsWith("http")
                          ? rawImg
                          : `${API_BASE}/${rawImg.replace(/^\//, "")}`
                        : null;

                      return (
                        <th key={inst._id} className="cmp-cell-inst cmp-inst-header-cell">
                          <div className="cmp-inst-header-card">
                            <button
                              type="button"
                              className="cmp-remove-btn"
                              onClick={() => handleRemove(inst._id)}
                              title={`Remove ${inst.name} from comparison`}
                              aria-label={`Remove ${inst.name}`}
                            >
                              ✕
                            </button>

                            <div className="cmp-avatar-wrap">
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={inst.name}
                                  className="cmp-avatar-img"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                    if (e.currentTarget.nextSibling) {
                                      e.currentTarget.nextSibling.style.display = "flex";
                                    }
                                  }}
                                />
                              ) : null}
                              <div
                                className="cmp-avatar-placeholder"
                                style={{ display: imgSrc ? "none" : "flex" }}
                              >
                                {av}
                              </div>
                            </div>

                            <h2 className="cmp-inst-name">
                              <Link to={`/institutes/${inst._id}`}>{inst.name}</Link>
                            </h2>

                            <div className="cmp-status-row">
                              {inst.isVerified ? (
                                <span className="cmp-badge cmp-badge--verified">
                                  ✓ Verified Partner
                                </span>
                              ) : (
                                <span className="cmp-badge cmp-badge--pending">
                                  Pending Verification
                                </span>
                              )}
                              {inst.rating > 0 ? (
                                <span className="cmp-badge cmp-badge--rating">
                                  ★ {inst.rating.toFixed(1)} <small>({inst.reviewCount || 0})</small>
                                </span>
                              ) : (
                                <span className="cmp-badge cmp-badge--rating-new">
                                  ★ New
                                </span>
                              )}
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {/* Row 1: Estimated Fees */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Estimated Fees</span>
                      <span className="cmp-label-hint">Tuition / course cost</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst cmp-cell-price">
                        {formatFees(inst.fees)}
                      </td>
                    ))}
                  </tr>

                  {/* Row 2: Program Duration */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Program Duration</span>
                      <span className="cmp-label-hint">Standard timeline</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst">
                        <span className="cmp-duration-badge">⏱ {inst.duration || "Flexible"}</span>
                      </td>
                    ))}
                  </tr>

                  {/* Row 3: Campus Location */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Campus Location</span>
                      <span className="cmp-label-hint">Physical center</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst cmp-cell-location">
                        📍 <strong>{inst.location || "Not specified"}</strong>
                      </td>
                    ))}
                  </tr>

                  {/* Row 4: Total Programs */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Available Tracks</span>
                      <span className="cmp-label-hint">Course offerings count</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst">
                        <span className="cmp-tracks-badge">
                          {Array.isArray(inst.courses) ? inst.courses.length : 0} Programs Offered
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Row 5: About Institute */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">About Institute</span>
                      <span className="cmp-label-hint">Institutional summary</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst cmp-cell-desc">
                        <p className="cmp-desc-content">
                          {inst.description || "No description provided."}
                        </p>
                      </td>
                    ))}
                  </tr>

                  {/* Row 6: Courses Offered */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Courses Offered</span>
                      <span className="cmp-label-hint">Specialized curricula</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst cmp-cell-courses">
                        {Array.isArray(inst.courses) && inst.courses.length > 0 ? (
                          <div className="cmp-courses-list">
                            {inst.courses.map((course, idx) => (
                              <span key={idx} className="cmp-course-tag">
                                {course}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="cmp-empty-text">No courses listed</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* Row 7: Admissions Contact */}
                  <tr className="cmp-tr">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Admissions Contact</span>
                      <span className="cmp-label-hint">Inquiry channels</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst cmp-cell-contact">
                        {inst.contactEmail && (
                          <div className="cmp-contact-row">
                            ✉️ <a href={`mailto:${inst.contactEmail}`} className="cmp-contact-link">{inst.contactEmail}</a>
                          </div>
                        )}
                        {inst.contactPhone && (
                          <div className="cmp-contact-row">
                            📞 <a href={`tel:${inst.contactPhone}`} className="cmp-contact-link">{inst.contactPhone}</a>
                          </div>
                        )}
                        {!inst.contactEmail && !inst.contactPhone && (
                          <span className="cmp-empty-text">Contact via profile</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* Row 8: Actions */}
                  <tr className="cmp-tr cmp-tr-actions">
                    <td className="cmp-cell-label">
                      <span className="cmp-label-text">Next Steps</span>
                    </td>
                    {comparedInstitutes.map((inst) => (
                      <td key={inst._id} className="cmp-cell-inst cmp-cell-action">
                        <div className="cmp-action-stack">
                          <Link to={`/institutes/${inst._id}`} className="cmp-btn-view">
                            View Full Profile
                          </Link>
                          <Link
                            to={`/institutes/${inst._id}#apply`}
                            className="cmp-btn-apply"
                          >
                            Apply for Admission →
                          </Link>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
