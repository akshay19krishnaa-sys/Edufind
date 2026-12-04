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

export default function InstituteStudents() {
  const { enrollments, courses, enrollmentsLoading, enrollmentsError, refreshEnrollments } =
    useInstituteWorkspace();

  const [courseFilter, setCourseFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = enrollments.filter((enr) => {
    const cId = enr.course?._id || enr.course;
    if (courseFilter !== "all" && cId !== courseFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const name = (enr.studentName || enr.student?.name || "").toLowerCase();
      const email = (enr.studentEmail || enr.student?.email || "").toLowerCase();
      const enrId = (enr.enrollmentId || "").toLowerCase();
      const courseTitle = (enr.courseTitle || enr.course?.title || "").toLowerCase();
      return name.includes(q) || email.includes(q) || enrId.includes(q) || courseTitle.includes(q);
    }
    return true;
  });

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Enrolled Roster</p>
          <h1 className="iw-page-title">Students &amp; Enrollments</h1>
          <p className="iw-page-subtitle">
            View all students who have completed enrollment across your published courses.
          </p>
        </div>
        <div className="iw-header-actions">
          <button type="button" className="iw-btn iw-btn--outline" onClick={refreshEnrollments}>
            Refresh
          </button>
        </div>
      </div>

      {enrollmentsError && <div className="iw-alert iw-alert--error">{enrollmentsError}</div>}

      <div className="iw-toolbar">
        <div className="iw-search-wrap" style={{ flex: 1 }}>
          <input
            type="search"
            className="iw-input iw-search-input"
            style={{ maxWidth: "340px" }}
            placeholder="Search student name, email, or enrollment ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="iw-select"
            style={{ maxWidth: "260px" }}
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="all">All Courses ({enrollments.length})</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="iw-panel">
        {enrollmentsLoading ? (
          <div className="iw-empty"><p>Loading enrolled students...</p></div>
        ) : filtered.length === 0 ? (
          <div className="iw-empty">
            <h3>No enrolled students found</h3>
            <p>Confirmed student enrollments after course fee payment will appear here.</p>
          </div>
        ) : (
          <div className="iw-table-wrap">
            <table className="iw-table">
              <thead>
                <tr>
                  <th>Enrollment ID</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Fee Paid</th>
                  <th>Enrolled Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((enr) => (
                  <tr key={enr._id}>
                    <td><code style={{ fontSize: "0.8rem" }}>{enr.enrollmentId}</code></td>
                    <td>
                      <strong>{enr.studentName || enr.student?.name || "Student"}</strong>
                      <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>
                        {enr.studentEmail || enr.student?.email}
                        {enr.student?.phone ? ` · ${enr.student.phone}` : ""}
                      </div>
                    </td>
                    <td>
                      <div>{enr.courseTitle || enr.course?.title}</div>
                      {enr.course?.mode && (
                        <div style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>
                          {enr.course.mode} · {enr.course.duration}
                        </div>
                      )}
                    </td>
                    <td><strong>₹{Number(enr.amount || 0).toLocaleString("en-IN")}</strong></td>
                    <td>{formatDate(enr.enrollmentDate || enr.createdAt)}</td>
                    <td>
                      <span
                        className={`iw-pill ${
                          enr.enrollmentStatus === "active"
                            ? "iw-pill--success"
                            : enr.enrollmentStatus === "completed"
                            ? "iw-pill--teal"
                            : "iw-pill--neutral"
                        }`}
                      >
                        {enr.enrollmentStatus}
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
  );
}
