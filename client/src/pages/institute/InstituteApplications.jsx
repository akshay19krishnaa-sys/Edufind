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

export default function InstituteApplications() {
  const {
    API_BASE,
    token,
    applications,
    setApplications,
    applicationsLoading,
    applicationsError,
    refreshApplications,
  } = useInstituteWorkspace();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const openDetails = (app) => {
    setSelectedApp(app);
    setDecisionNotes(app.decisionNotes || "");
  };

  const handleDecision = async (appId, newStatus, customNote = null) => {
    setUpdatingId(appId);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE}/api/applications/${appId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: newStatus,
          decisionNotes:
            customNote !== null
              ? customNote
              : newStatus === "accepted"
              ? "Your application has been reviewed and accepted!"
              : "Thank you for applying. Currently, we are unable to accept your application.",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to update application status");

      setApplications((prev) =>
        prev.map((a) => (a._id === appId ? { ...a, ...data.application } : a))
      );
      if (selectedApp?._id === appId) {
        setSelectedApp((prev) => ({ ...prev, ...data.application }));
      }
      setFeedback({ type: "success", text: `Application marked as ${newStatus}.` });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = applications.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const name = (a.fullName || a.student?.name || "").toLowerCase();
      const email = (a.email || a.student?.email || "").toLowerCase();
      const course = (a.courseId?.title || a.course || "").toLowerCase();
      return name.includes(q) || email.includes(q) || course.includes(q);
    }
    return true;
  });

  const counts = {
    all: applications.length,
    pending: applications.filter((a) => a.status === "pending").length,
    accepted: applications.filter((a) => a.status === "accepted").length,
    rejected: applications.filter((a) => a.status === "rejected").length,
  };

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Admissions Pipeline</p>
          <h1 className="iw-page-title">Applications</h1>
          <p className="iw-page-subtitle">
            Review student admission requests, inspect statements of purpose, and record decisions.
          </p>
        </div>
        <div className="iw-header-actions">
          <button type="button" className="iw-btn iw-btn--outline" onClick={refreshApplications}>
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

      {applicationsError && <div className="iw-alert iw-alert--error">{applicationsError}</div>}

      <div className="iw-toolbar">
        <div className="iw-tabs">
          {[
            { key: "all", label: `All (${counts.all})` },
            { key: "pending", label: `Pending (${counts.pending})` },
            { key: "accepted", label: `Accepted (${counts.accepted})` },
            { key: "rejected", label: `Rejected (${counts.rejected})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`iw-tab ${statusFilter === tab.key ? "is-active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="iw-input iw-search-input"
          placeholder="Search applicant name, email, or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="iw-panel">
        {applicationsLoading ? (
          <div className="iw-empty"><p>Loading applications...</p></div>
        ) : filtered.length === 0 ? (
          <div className="iw-empty">
            <h3>No applications found</h3>
            <p>Applications submitted by students for your institute or courses will appear here.</p>
          </div>
        ) : (
          <div className="iw-table-wrap">
            <table className="iw-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Course Applied</th>
                  <th>Qualification</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => {
                  const busy = updatingId === app._id;
                  return (
                    <tr key={app._id}>
                      <td>
                        <strong>{app.fullName || app.student?.name || "Student"}</strong>
                        <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>
                          {app.email || app.student?.email}
                        </div>
                      </td>
                      <td>{app.courseId?.title || app.course || "General Admission"}</td>
                      <td>{app.qualification || app.student?.qualification || "—"}</td>
                      <td>{formatDate(app.createdAt)}</td>
                      <td>
                        <span
                          className={`iw-pill ${
                            app.status === "accepted"
                              ? "iw-pill--success"
                              : app.status === "rejected"
                              ? "iw-pill--danger"
                              : "iw-pill--warning"
                          }`}
                        >
                          {app.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                          <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => openDetails(app)}>
                            Details
                          </button>
                          {app.status !== "accepted" && (
                            <button
                              type="button"
                              className="iw-btn iw-btn--sm iw-btn--teal"
                              onClick={() => handleDecision(app._id, "accepted")}
                              disabled={busy}
                            >
                              Accept
                            </button>
                          )}
                          {app.status !== "rejected" && (
                            <button
                              type="button"
                              className="iw-btn iw-btn--sm iw-btn--danger"
                              onClick={() => handleDecision(app._id, "rejected")}
                              disabled={busy}
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Application Detail Modal */}
      {selectedApp && (
        <div className="iw-modal-backdrop" role="dialog" aria-modal="true">
          <div className="iw-modal">
            <div className="iw-modal-header">
              <div>
                <h2 className="iw-panel-title">{selectedApp.fullName || selectedApp.student?.name}</h2>
                <p style={{ fontSize: "0.8rem", color: "var(--color-text-subtle)" }}>
                  Applied for {selectedApp.courseId?.title || selectedApp.course} · {formatDate(selectedApp.createdAt)}
                </p>
              </div>
              <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => setSelectedApp(null)}>
                Close
              </button>
            </div>
            <div className="iw-modal-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="iw-form-grid">
                <div>
                  <div className="iw-label">Email</div>
                  <div>{selectedApp.email || selectedApp.student?.email || "—"}</div>
                </div>
                <div>
                  <div className="iw-label">Phone</div>
                  <div>{selectedApp.phone || selectedApp.student?.phone || "—"}</div>
                </div>
                <div>
                  <div className="iw-label">Qualification</div>
                  <div>{selectedApp.qualification || selectedApp.student?.qualification || "—"}</div>
                </div>
                <div>
                  <div className="iw-label">Current Status</div>
                  <span
                    className={`iw-pill ${
                      selectedApp.status === "accepted"
                        ? "iw-pill--success"
                        : selectedApp.status === "rejected"
                        ? "iw-pill--danger"
                        : "iw-pill--warning"
                    }`}
                  >
                    {selectedApp.status}
                  </span>
                </div>
              </div>

              <div>
                <div className="iw-label" style={{ marginBottom: "4px" }}>Statement of Purpose</div>
                <div style={{ padding: "12px", background: "#f8fafc", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "0.88rem" }}>
                  {selectedApp.statement || "No statement provided."}
                </div>
              </div>

              <div className="iw-field">
                <label className="iw-label">Decision Notes (sent to student)</label>
                <textarea
                  rows={2}
                  className="iw-textarea"
                  value={decisionNotes}
                  onChange={(e) => setDecisionNotes(e.target.value)}
                  placeholder="Optional welcome message or feedback..."
                />
              </div>
            </div>
            <div className="iw-modal-footer">
              <button
                type="button"
                className="iw-btn iw-btn--danger"
                onClick={() => handleDecision(selectedApp._id, "rejected", decisionNotes)}
                disabled={updatingId === selectedApp._id}
              >
                Reject Application
              </button>
              <button
                type="button"
                className="iw-btn iw-btn--teal"
                onClick={() => handleDecision(selectedApp._id, "accepted", decisionNotes)}
                disabled={updatingId === selectedApp._id}
              >
                Accept Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
