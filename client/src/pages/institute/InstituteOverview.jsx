import { Link } from "react-router-dom";
import { useInstituteWorkspace } from "../../context/useInstituteWorkspace";

function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function InstituteOverview() {
  const {
    institute,
    courses,
    applications,
    enrollments,
    revenueSummary,
    reviewStats,
    coursesLoading,
    applicationsLoading,
  } = useInstituteWorkspace();

  const instId = institute?._id || institute?.id;
  const publishedCount = courses.filter((c) => c.status === "published").length;
  const draftCount = courses.filter((c) => c.status === "draft").length;
  const pendingAppsCount = applications.filter((a) => a.status === "pending").length;
  const acceptedAppsCount = applications.filter((a) => a.status === "accepted").length;

  const recentApps = applications.slice(0, 5);

  // Compute per-course application & enrollment counts from real state
  const coursePerformance = courses.slice(0, 6).map((c) => {
    const appCount = applications.filter(
      (a) => (a.courseId?._id || a.courseId) === c._id || a.course === c.title
    ).length;
    const enrCount = enrollments.filter(
      (e) => (e.course?._id || e.course) === c._id || e.courseTitle === c.title
    ).length;
    return { ...c, appCount, enrCount };
  });

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Institute Overview</p>
          <h1 className="iw-page-title">Welcome back, {institute?.name || "Partner"}</h1>
          <p className="iw-page-subtitle">
            Monitor admissions, course performance, enrollments, and revenue in one structured workspace.
          </p>
        </div>
        <div className="iw-header-actions">
          <Link to="/institute/profile" className="iw-btn iw-btn--outline">
            Edit Profile
          </Link>
          <Link to="/institute/courses" className="iw-btn iw-btn--teal">
            + Add New Course
          </Link>
        </div>
      </div>

      {!institute?.isVerified && (
        <div className="iw-alert iw-alert--info">
          <span>
            <strong>Verification Pending:</strong> Your institute profile is currently under EduFind admin review.
            Complete your logo, cover banner, and published courses to speed up verification.
          </span>
          <Link to="/institute/profile" className="iw-btn iw-btn--sm iw-btn--outline">
            Complete Profile
          </Link>
        </div>
      )}

      {/* KPI Strip */}
      <div className="iw-metrics-strip">
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Published Courses</div>
          <div className="iw-metric-value">{coursesLoading ? "…" : publishedCount}</div>
          <div className="iw-metric-note">{draftCount} draft · {courses.length} total</div>
        </div>
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Pending Applications</div>
          <div className="iw-metric-value">{applicationsLoading ? "…" : pendingAppsCount}</div>
          <div className="iw-metric-note">{acceptedAppsCount} accepted · {applications.length} total</div>
        </div>
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Enrolled Students</div>
          <div className="iw-metric-value">{enrollments.length}</div>
          <div className="iw-metric-note">Confirmed paid enrollments</div>
        </div>
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Total Revenue</div>
          <div className="iw-metric-value">{formatINR(revenueSummary.totalRevenue)}</div>
          <div className="iw-metric-note">{revenueSummary.completedCount} completed payment(s)</div>
        </div>
      </div>

      <div className="iw-split-grid">
        {/* Left Column: Recent Applications + Course Performance */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <section className="iw-panel">
            <div className="iw-panel-header">
              <h2 className="iw-panel-title">Recent Applications</h2>
              <Link to="/institute/applications" className="iw-btn iw-btn--sm iw-btn--outline">
                View All
              </Link>
            </div>
            {recentApps.length === 0 ? (
              <div className="iw-empty">
                <h3>No applications received yet</h3>
                <p>Published courses appear in EduFind search so students can submit admission applications.</p>
              </div>
            ) : (
              <div className="iw-table-wrap">
                <table className="iw-table">
                  <thead>
                    <tr>
                      <th>Applicant</th>
                      <th>Course</th>
                      <th>Submitted</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApps.map((app) => (
                      <tr key={app._id}>
                        <td>
                          <strong>{app.fullName || app.student?.name || "Student"}</strong>
                          <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>
                            {app.email || app.student?.email}
                          </div>
                        </td>
                        <td>{app.courseId?.title || app.course || "General Admission"}</td>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="iw-panel">
            <div className="iw-panel-header">
              <h2 className="iw-panel-title">Course Performance Summary</h2>
              <Link to="/institute/courses" className="iw-btn iw-btn--sm iw-btn--outline">
                Manage Courses
              </Link>
            </div>
            {coursePerformance.length === 0 ? (
              <div className="iw-empty">
                <h3>No courses created yet</h3>
                <p>Create your first course to attract students and receive applications.</p>
                <Link to="/institute/courses" className="iw-btn iw-btn--teal iw-btn--sm">
                  Create Course
                </Link>
              </div>
            ) : (
              <div className="iw-table-wrap">
                <table className="iw-table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Fee</th>
                      <th>Applications</th>
                      <th>Enrolled</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coursePerformance.map((c) => (
                      <tr key={c._id}>
                        <td>
                          <strong>{c.title}</strong>
                          <div style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>
                            {c.category} · {c.mode}
                          </div>
                        </td>
                        <td>{formatINR(c.fees)}</td>
                        <td>{c.appCount}</td>
                        <td>{c.enrCount}</td>
                        <td>
                          <span
                            className={`iw-pill ${
                              c.status === "published"
                                ? "iw-pill--success"
                                : c.status === "draft"
                                ? "iw-pill--neutral"
                                : "iw-pill--warning"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Quick Actions + Reputation */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <section className="iw-panel">
            <div className="iw-panel-header">
              <h2 className="iw-panel-title">Quick Actions</h2>
            </div>
            <div className="iw-panel-body" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <Link to="/institute/courses" className="iw-btn iw-btn--primary" style={{ justifyContent: "space-between" }}>
                <span>Create or Publish a Course</span>
                <span>→</span>
              </Link>
              <Link to="/institute/applications" className="iw-btn iw-btn--outline" style={{ justifyContent: "space-between" }}>
                <span>Review Pending Applications ({pendingAppsCount})</span>
                <span>→</span>
              </Link>
              <Link to="/institute/students" className="iw-btn iw-btn--outline" style={{ justifyContent: "space-between" }}>
                <span>View Enrolled Students ({enrollments.length})</span>
                <span>→</span>
              </Link>
              <Link to="/institute/profile" className="iw-btn iw-btn--outline" style={{ justifyContent: "space-between" }}>
                <span>Update Logo &amp; Cover Banner</span>
                <span>→</span>
              </Link>
              {instId && (
                <Link
                  to={`/institutes/${instId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="iw-btn iw-btn--outline"
                  style={{ justifyContent: "space-between" }}
                >
                  <span>Preview Public Institute Listing</span>
                  <span>↗</span>
                </Link>
              )}
            </div>
          </section>

          <section className="iw-panel">
            <div className="iw-panel-header">
              <h2 className="iw-panel-title">Student Rating Snapshot</h2>
              <Link to="/institute/reviews" className="iw-btn iw-btn--sm iw-btn--outline">
                Details
              </Link>
            </div>
            <div className="iw-panel-body">
              <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "8px" }}>
                <span style={{ fontSize: "2.1rem", fontWeight: 800, color: "var(--color-primary)" }}>
                  {reviewStats.averageRating ? reviewStats.averageRating.toFixed(1) : "0.0"}
                </span>
                <span style={{ color: "var(--color-accent-dark)", fontWeight: 700 }}>★ / 5.0</span>
              </div>
              <p style={{ fontSize: "0.84rem", color: "var(--color-text-muted)" }}>
                Based on {reviewStats.totalReviews} verified student review(s).
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
