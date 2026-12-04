import { useState } from "react";
import { useInstituteWorkspace } from "../../context/useInstituteWorkspace";

const COURSE_CATEGORIES = [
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
const COURSE_LEVELS = ["Beginner", "Intermediate", "Advanced", "All Levels"];
const COURSE_MODES = ["Online", "Offline", "Hybrid"];

const INITIAL_FORM = {
  title: "",
  category: "Web Development",
  level: "All Levels",
  duration: "",
  fees: "",
  mode: "Offline",
  status: "published",
  description: "",
  image: "",
  imagePublicId: "",
};

export default function InstituteCourses() {
  const { API_BASE, token, courses, setCourses, coursesLoading, coursesError, refreshCourses } =
    useInstituteWorkspace();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionId, setActionId] = useState(null);

  const openCreateModal = () => {
    setEditingCourse(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setForm({
      title: course.title || "",
      category: course.category || "General",
      level: course.level || "All Levels",
      duration: course.duration || "",
      fees: course.fees !== undefined ? String(course.fees) : "",
      mode: course.mode || "Offline",
      status: course.status === "draft" ? "draft" : "published",
      description: course.description || "",
      image: course.image || "",
      imagePublicId: course.imagePublicId || "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingImg(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const endpoint = editingCourse?._id
        ? `${API_BASE}/api/upload/course/${editingCourse._id}`
        : `${API_BASE}/api/upload/course-image`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to upload course image");
      setForm((prev) => ({
        ...prev,
        image: data.image || "",
        imagePublicId: data.imagePublicId || "",
      }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError("Course title is required.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const url = editingCourse
        ? `${API_BASE}/api/courses/${editingCourse._id}`
        : `${API_BASE}/api/courses`;
      const res = await fetch(url, {
        method: editingCourse ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          title: form.title.trim(),
          fees: Number(form.fees) || 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to save course");

      if (editingCourse) {
        setCourses((prev) => prev.map((c) => (c._id === editingCourse._id ? data.course : c)));
        setFeedback({ type: "success", text: `Updated "${data.course.title}".` });
      } else {
        setCourses((prev) => [data.course, ...prev]);
        setFeedback({ type: "success", text: `Created "${data.course.title}".` });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (course) => {
    const nextStatus = course.status === "published" ? "draft" : "published";
    setActionId(course._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE}/api/courses/${course._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to update status");
      setCourses((prev) => prev.map((c) => (c._id === course._id ? data.course : c)));
      setFeedback({
        type: "success",
        text: `"${course.title}" is now ${nextStatus}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteCourse = async (course) => {
    if (!window.confirm(`Delete "${course.title}"? This action cannot be undone.`)) return;
    setActionId(course._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE}/api/courses/${course._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to delete course");
      setCourses((prev) => prev.filter((c) => c._id !== course._id));
      setFeedback({ type: "success", text: `Deleted "${course.title}".` });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setActionId(null);
    }
  };

  const filteredCourses = courses.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (c.title || "").toLowerCase().includes(q) ||
        (c.category || "").toLowerCase().includes(q) ||
        (c.mode || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const counts = {
    all: courses.length,
    published: courses.filter((c) => c.status === "published").length,
    draft: courses.filter((c) => c.status === "draft").length,
  };

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Academic Catalog</p>
          <h1 className="iw-page-title">Course Management</h1>
          <p className="iw-page-subtitle">
            Create, edit, publish, or unpublish courses offered by your institute.
          </p>
        </div>
        <div className="iw-header-actions">
          <button type="button" className="iw-btn iw-btn--outline" onClick={refreshCourses}>
            Refresh
          </button>
          <button type="button" className="iw-btn iw-btn--teal" onClick={openCreateModal}>
            + Create Course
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

      {coursesError && <div className="iw-alert iw-alert--error">{coursesError}</div>}

      <div className="iw-toolbar">
        <div className="iw-tabs">
          {[
            { key: "all", label: `All (${counts.all})` },
            { key: "published", label: `Published (${counts.published})` },
            { key: "draft", label: `Draft / Unpublished (${counts.draft})` },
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

        <div className="iw-search-wrap">
          <input
            type="search"
            className="iw-input iw-search-input"
            placeholder="Search courses by title, category, mode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <section className="iw-panel">
        {coursesLoading ? (
          <div className="iw-empty"><p>Loading courses...</p></div>
        ) : filteredCourses.length === 0 ? (
          <div className="iw-empty">
            <h3>No courses match your filter</h3>
            <p>Create a new course or clear your search/status filter to view all courses.</p>
            <button type="button" className="iw-btn iw-btn--teal iw-btn--sm" onClick={openCreateModal}>
              + Create Course
            </button>
          </div>
        ) : (
          <div className="iw-table-wrap">
            <table className="iw-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Category &amp; Level</th>
                  <th>Mode &amp; Duration</th>
                  <th>Fees</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCourses.map((c) => {
                  const busy = actionId === c._id;
                  return (
                    <tr key={c._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          {c.image ? (
                            <img
                              src={c.image.startsWith("http") ? c.image : `${API_BASE}/${c.image.replace(/^\//, "")}`}
                              alt={c.title}
                              style={{ width: "44px", height: "44px", borderRadius: "8px", objectFit: "cover", flexShrink: 0 }}
                            />
                          ) : (
                            <div
                              style={{
                                width: "44px",
                                height: "44px",
                                borderRadius: "8px",
                                background: "var(--color-mint)",
                                color: "var(--color-deep-teal)",
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              {(c.title || "C")[0].toUpperCase()}
                            </div>
                          )}
                          <div>
                            <strong>{c.title}</strong>
                            <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>
                              {(c.description || "").slice(0, 65)}
                              {(c.description || "").length > 65 ? "…" : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{c.category || "General"}</div>
                        <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>{c.level}</div>
                      </td>
                      <td>
                        <div>{c.mode}</div>
                        <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>{c.duration}</div>
                      </td>
                      <td><strong>₹{Number(c.fees || 0).toLocaleString("en-IN")}</strong></td>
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
                      <td>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                          <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => openEditModal(c)} disabled={busy}>
                            Edit
                          </button>
                          <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => handleToggleStatus(c)} disabled={busy}>
                            {c.status === "published" ? "Unpublish" : "Publish"}
                          </button>
                          <button type="button" className="iw-btn iw-btn--sm iw-btn--danger" onClick={() => handleDeleteCourse(c)} disabled={busy}>
                            Delete
                          </button>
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="iw-modal-backdrop" role="dialog" aria-modal="true">
          <div className="iw-modal">
            <div className="iw-modal-header">
              <h2 className="iw-panel-title">{editingCourse ? "Edit Course" : "Create New Course"}</h2>
              <button type="button" className="iw-btn iw-btn--sm iw-btn--outline" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSaveCourse}>
              <div className="iw-modal-body">
                {formError && <div className="iw-alert iw-alert--error">{formError}</div>}
                <div className="iw-form-grid">
                  <div className="iw-field iw-field--full">
                    <label className="iw-label">Course Title *</label>
                    <input
                      className="iw-input"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Full Stack MERN Development"
                      required
                    />
                  </div>
                  <div className="iw-field">
                    <label className="iw-label">Category</label>
                    <select className="iw-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {COURSE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div className="iw-field">
                    <label className="iw-label">Level</label>
                    <select className="iw-select" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                      {COURSE_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                    </select>
                  </div>
                  <div className="iw-field">
                    <label className="iw-label">Mode</label>
                    <select className="iw-select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                      {COURSE_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="iw-field">
                    <label className="iw-label">Duration</label>
                    <input
                      className="iw-input"
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      placeholder="e.g. 6 Months"
                    />
                  </div>
                  <div className="iw-field">
                    <label className="iw-label">Fees (INR ₹) *</label>
                    <input
                      type="number"
                      min="0"
                      className="iw-input"
                      value={form.fees}
                      onChange={(e) => setForm({ ...form, fees: e.target.value })}
                      required
                    />
                  </div>
                  <div className="iw-field">
                    <label className="iw-label">Visibility Status</label>
                    <select className="iw-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="published">Published (Visible to students)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  </div>
                  <div className="iw-field iw-field--full">
                    <label className="iw-label">Course Cover Image</label>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} disabled={uploadingImg} />
                    {uploadingImg && <span style={{ fontSize: "0.78rem", color: "var(--color-secondary)" }}>Uploading image...</span>}
                    {form.image && (
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "6px" }}>
                        <img
                          src={form.image.startsWith("http") ? form.image : `${API_BASE}/${form.image.replace(/^\//, "")}`}
                          alt="Preview"
                          style={{ width: "64px", height: "42px", borderRadius: "6px", objectFit: "cover" }}
                        />
                        <button type="button" className="iw-btn iw-btn--sm iw-btn--danger" onClick={() => setForm({ ...form, image: "", imagePublicId: "" })}>
                          Remove Image
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="iw-field iw-field--full">
                    <label className="iw-label">Description</label>
                    <textarea
                      rows={3}
                      className="iw-textarea"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Syllabus highlights, outcomes, and prerequisites..."
                    />
                  </div>
                </div>
              </div>
              <div className="iw-modal-footer">
                <button type="button" className="iw-btn iw-btn--outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="iw-btn iw-btn--teal" disabled={saving || uploadingImg}>
                  {saving ? "Saving..." : editingCourse ? "Save Changes" : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
