import { Link, useNavigate } from "react-router-dom";
import { useInstituteWorkspace } from "../../context/useInstituteWorkspace";

export default function InstituteSettings() {
  const { institute, logout } = useInstituteWorkspace();
  const navigate = useNavigate();

  const instId = institute?._id || institute?.id;

  const handleLogout = () => {
    logout();
    navigate("/institute/login", { replace: true });
  };

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Workspace Configuration</p>
          <h1 className="iw-page-title">Account &amp; Institute Settings</h1>
          <p className="iw-page-subtitle">
            Review your partner account identity, verification standing, and active session controls.
          </p>
        </div>
      </div>

      <div className="iw-split-grid">
        <section className="iw-panel">
          <div className="iw-panel-header">
            <h2 className="iw-panel-title">Account Identity &amp; Verification</h2>
          </div>
          <div className="iw-panel-body" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="iw-form-grid">
              <div>
                <div className="iw-label">Registered Email</div>
                <div style={{ marginTop: "4px", fontWeight: 600 }}>{institute?.contactEmail || "—"}</div>
              </div>
              <div>
                <div className="iw-label">Partner Role</div>
                <div style={{ marginTop: "4px", fontWeight: 600, textTransform: "capitalize" }}>
                  {institute?.role || "institute"}
                </div>
              </div>
              <div>
                <div className="iw-label">Verification Status</div>
                <div style={{ marginTop: "4px" }}>
                  <span className={`iw-pill ${institute?.isVerified ? "iw-pill--success" : "iw-pill--warning"}`}>
                    {institute?.isVerified ? "Verified Partner" : "Pending Admin Review"}
                  </span>
                </div>
              </div>
              <div>
                <div className="iw-label">Account Standing</div>
                <div style={{ marginTop: "4px" }}>
                  <span className={`iw-pill ${institute?.isActive !== false ? "iw-pill--success" : "iw-pill--danger"}`}>
                    {institute?.isActive !== false ? "Active" : "Suspended"}
                  </span>
                </div>
              </div>
            </div>

            {institute?.rejectionReason && (
              <div className="iw-alert iw-alert--error">
                <strong>Admin Note:</strong> {institute.rejectionReason}
              </div>
            )}
          </div>
        </section>

        <section className="iw-panel">
          <div className="iw-panel-header">
            <h2 className="iw-panel-title">Public Visibility &amp; Session</h2>
          </div>
          <div className="iw-panel-body" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <p style={{ fontSize: "0.86rem", color: "var(--color-text-muted)" }}>
              Your public profile, published courses, and student reviews are visible to students on EduFind.
            </p>
            {instId && (
              <Link to={`/institutes/${instId}`} target="_blank" rel="noreferrer" className="iw-btn iw-btn--outline">
                Open Public Institute Page ↗
              </Link>
            )}
            <Link to="/institute/profile" className="iw-btn iw-btn--teal">
              Edit Profile &amp; Contact Details
            </Link>
            <hr style={{ border: "none", borderTop: "1px solid var(--color-border)", margin: "4px 0" }} />
            <button type="button" className="iw-btn iw-btn--danger" onClick={handleLogout}>
              Sign Out of Institute Workspace
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
