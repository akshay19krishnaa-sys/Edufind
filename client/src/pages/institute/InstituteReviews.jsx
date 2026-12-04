import { useState } from "react";
import { useInstituteWorkspace } from "../../context/useInstituteWorkspace";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function InstituteReviews() {
  const { API_BASE, institute, reviews, reviewStats, reviewsLoading, reviewsError, refreshReviews } =
    useInstituteWorkspace();

  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState("Inappropriate or abusive content");
  const [reportNotes, setReportNotes] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    setSubmittingReport(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE}/api/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "review",
          targetId: reportTarget._id,
          targetLabel: `${reportTarget.student?.name || "Student"} (${reportTarget.rating}★)`,
          reason: reportReason,
          description: reportNotes,
          reporterName: institute?.name || "Partner Institute",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to submit report");
      setFeedback({ type: "success", text: "Review reported to EduFind moderation team." });
      setReportTarget(null);
      setReportNotes("");
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Student Feedback</p>
          <h1 className="iw-page-title">Reviews &amp; Ratings</h1>
          <p className="iw-page-subtitle">
            Monitor student ratings, read feedback, and flag inappropriate reviews for moderation.
          </p>
        </div>
        <div className="iw-header-actions">
          <button type="button" className="iw-btn iw-btn--outline" onClick={refreshReviews}>
            Refresh
          </button>
        </div>
      </div>

      {feedback.text && (
        <div className={`iw-alert ${feedback.type === "error" ? "iw-alert--error" : "iw-alert--success"}`}>
          <span>{feedback.text}</span>
          <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => setFeedback({ type: "", text: "" })}>
            Dismiss
          </button>
        </div>
      )}

      {reviewsError && <div className="iw-alert iw-alert--error">{reviewsError}</div>}

      <div className="iw-split-grid">
        <section className="iw-panel">
          <div className="iw-panel-header">
            <h2 className="iw-panel-title">Student Reviews ({reviews.length})</h2>
          </div>
          {reviewsLoading ? (
            <div className="iw-empty"><p>Loading reviews...</p></div>
          ) : reviews.length === 0 ? (
            <div className="iw-empty">
              <h3>No student reviews yet</h3>
              <p>Verified student reviews submitted on your public institute page will appear here.</p>
            </div>
          ) : (
            <div className="iw-panel-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {reviews.map((rev) => (
                <article
                  key={rev._id}
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    border: "1px solid var(--color-border)",
                    background: "#f8fafc",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                    <div>
                      <strong>{rev.student?.name || "Student"}</strong>
                      <div style={{ fontSize: "0.78rem", color: "var(--color-text-subtle)" }}>
                        {formatDate(rev.createdAt)}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span className="iw-pill iw-pill--teal">{"★".repeat(Math.round(rev.rating || 0))} ({rev.rating}/5)</span>
                      <button
                        type="button"
                        className="iw-btn iw-btn--sm iw-btn--outline"
                        onClick={() => setReportTarget(rev)}
                      >
                        Report
                      </button>
                    </div>
                  </div>
                  {rev.comment && (
                    <p style={{ marginTop: "10px", fontSize: "0.9rem", color: "var(--color-primary)" }}>
                      {rev.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="iw-panel">
          <div className="iw-panel-header">
            <h2 className="iw-panel-title">Rating Distribution</h2>
          </div>
          <div className="iw-panel-body">
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "16px" }}>
              <span style={{ fontSize: "2.4rem", fontWeight: 800 }}>
                {reviewStats.averageRating ? reviewStats.averageRating.toFixed(1) : "0.0"}
              </span>
              <span style={{ color: "var(--color-accent-dark)", fontWeight: 700 }}>★ out of 5</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviewStats.distribution[star] || 0;
                const pct = reviewStats.totalReviews > 0 ? Math.round((count / reviewStats.totalReviews) * 100) : 0;
                return (
                  <div key={star} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.84rem" }}>
                    <span style={{ width: "36px", fontWeight: 600 }}>{star} ★</span>
                    <div style={{ flex: 1, height: "8px", background: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "var(--color-secondary)" }} />
                    </div>
                    <span style={{ width: "30px", textAlign: "right", color: "var(--color-text-subtle)" }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {reportTarget && (
        <div className="iw-modal-backdrop" role="dialog" aria-modal="true">
          <div className="iw-modal">
            <div className="iw-modal-header">
              <h2 className="iw-panel-title">Report Review for Moderation</h2>
              <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => setReportTarget(null)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSubmitReport}>
              <div className="iw-modal-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div className="iw-field">
                  <label className="iw-label">Reason</label>
                  <select className="iw-select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                    <option>Inappropriate or abusive content</option>
                    <option>Spam or promotional content</option>
                    <option>Misleading or false information</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="iw-field">
                  <label className="iw-label">Additional Details</label>
                  <textarea
                    rows={3}
                    className="iw-textarea"
                    value={reportNotes}
                    onChange={(e) => setReportNotes(e.target.value)}
                    placeholder="Provide context for the EduFind moderation team..."
                  />
                </div>
              </div>
              <div className="iw-modal-footer">
                <button type="button" className="iw-btn iw-btn--outline" onClick={() => setReportTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="iw-btn iw-btn--danger" disabled={submittingReport}>
                  {submittingReport ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
