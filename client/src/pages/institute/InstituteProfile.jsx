import { useState } from "react";
import { useInstituteWorkspace } from "../../context/useInstituteWorkspace";

function buildProfileForm(institute) {
  return {
    name: institute?.name || "",
    description: institute?.description || "",
    location: institute?.location || "",
    fees: institute?.fees !== undefined ? String(institute.fees) : "",
    duration: institute?.duration || "",
    contactPhone: institute?.contactPhone || "",
    courses:
      Array.isArray(institute?.courses) && institute.courses.length > 0
        ? [...institute.courses]
        : [""],
  };
}

function InstituteProfileForm({
  institute,
  API_BASE,
  token,
  updateInstitute,
  profileLoading,
  onFeedback,
}) {
  const [form, setForm] = useState(() => buildProfileForm(institute));
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    onFeedback({ type: "", text: "" });
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        fees: Number(form.fees) || 0,
        duration: form.duration.trim(),
        contactPhone: form.contactPhone.trim(),
        image: institute?.image || "",
        logo: institute?.logo || "",
        logoPublicId: institute?.logoPublicId || "",
        coverImage: institute?.coverImage || "",
        coverImagePublicId: institute?.coverImagePublicId || "",
        courses: form.courses.map((c) => c.trim()).filter(Boolean),
      };

      const res = await fetch(`${API_BASE}/api/institutes/me/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to save profile");
      updateInstitute(data.institute);
      onFeedback({ type: "success", text: "Institute profile saved successfully." });
    } catch (err) {
      onFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="iw-panel-body" onSubmit={handleSaveProfile}>
      <div className="iw-form-grid">
        <div className="iw-field iw-field--full">
          <label className="iw-label">Institute Name *</label>
          <input
            className="iw-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            disabled={profileLoading}
          />
        </div>
        <div className="iw-field">
          <label className="iw-label">City / Location *</label>
          <input
            className="iw-input"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            required
          />
        </div>
        <div className="iw-field">
          <label className="iw-label">Contact Phone *</label>
          <input
            className="iw-input"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            required
          />
        </div>
        <div className="iw-field">
          <label className="iw-label">Typical Course Fees (₹)</label>
          <input
            type="number"
            min="0"
            className="iw-input"
            value={form.fees}
            onChange={(e) => setForm({ ...form, fees: e.target.value })}
          />
        </div>
        <div className="iw-field">
          <label className="iw-label">Typical Duration</label>
          <input
            className="iw-input"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            placeholder="e.g. 6 Months"
          />
        </div>
        <div className="iw-field iw-field--full">
          <label className="iw-label">About Your Institute *</label>
          <textarea
            rows={4}
            className="iw-textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
        </div>
        <div className="iw-field iw-field--full">
          <label className="iw-label">Key Course Tags (comma-separated)</label>
          <input
            className="iw-input"
            value={form.courses.join(", ")}
            onChange={(e) => setForm({ ...form, courses: e.target.value.split(",") })}
            placeholder="Full Stack Web Development, Data Science, UI/UX Design"
          />
        </div>
      </div>
      <div style={{ marginTop: "18px", display: "flex", justifyContent: "flex-end" }}>
        <button type="submit" className="iw-btn iw-btn--teal" disabled={saving}>
          {saving ? "Saving..." : "Save Profile Changes"}
        </button>
      </div>
    </form>
  );
}

export default function InstituteProfile() {
  const { API_BASE, token, institute, updateInstitute, profileLoading } = useInstituteWorkspace();

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const resolveMedia = (url) => {
    if (!url) return "";
    return url.startsWith("http") ? url : `${API_BASE}/${url.replace(/^\//, "")}`;
  };

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingLogo(true);
    setFeedback({ type: "", text: "" });
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${API_BASE}/api/upload/institute/logo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to upload logo");
      if (data.institute) updateInstitute(data.institute);
      setFeedback({ type: "success", text: "Institute logo uploaded successfully." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE}/api/upload/institute/logo`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to remove logo");
      if (data.institute) updateInstitute(data.institute);
      setFeedback({ type: "success", text: "Logo removed." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingCover(true);
    setFeedback({ type: "", text: "" });
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${API_BASE}/api/upload/institute/cover`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to upload cover image");
      if (data.institute) updateInstitute(data.institute);
      setFeedback({ type: "success", text: "Cover banner uploaded successfully." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleRemoveCover = async () => {
    setUploadingCover(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE}/api/upload/institute/cover`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to remove cover image");
      if (data.institute) updateInstitute(data.institute);
      setFeedback({ type: "success", text: "Cover banner removed." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingCover(false);
    }
  };

  const formKey = `${institute?._id || "init"}-${institute?.updatedAt || ""}`;

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Brand &amp; Presence</p>
          <h1 className="iw-page-title">Institute Profile</h1>
          <p className="iw-page-subtitle">
            Manage your Cloudinary media assets, contact details, fees overview, and public description.
          </p>
        </div>
      </div>

      {feedback.text && (
        <div className={`iw-alert ${feedback.type === "error" ? "iw-alert--error" : "iw-alert--success"}`}>
          <span>{feedback.text}</span>
          <button
            type="button"
            className="iw-btn iw-btn--sm iw-btn--outline"
            onClick={() => setFeedback({ type: "", text: "" })}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="iw-split-grid">
        <section className="iw-panel">
          <div className="iw-panel-header">
            <h2 className="iw-panel-title">General Information</h2>
          </div>
          <InstituteProfileForm
            key={formKey}
            institute={institute}
            API_BASE={API_BASE}
            token={token}
            updateInstitute={updateInstitute}
            profileLoading={profileLoading}
            onFeedback={setFeedback}
          />
        </section>

        {/* Media Assets (Cloudinary) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <section className="iw-panel">
            <div className="iw-panel-header">
              <h2 className="iw-panel-title">Institute Logo</h2>
            </div>
            <div className="iw-panel-body" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {institute?.logo ? (
                <img
                  src={resolveMedia(institute.logo)}
                  alt="Institute Logo"
                  style={{
                    width: "96px",
                    height: "96px",
                    borderRadius: "12px",
                    objectFit: "cover",
                    border: "1px solid var(--color-border)",
                  }}
                />
              ) : (
                <div
                  style={{
                    padding: "18px",
                    borderRadius: "10px",
                    background: "#f8fafc",
                    border: "1px dashed var(--color-border)",
                    fontSize: "0.84rem",
                    color: "var(--color-text-subtle)",
                  }}
                >
                  No logo uploaded yet.
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadLogo}
                disabled={uploadingLogo}
              />
              {institute?.logo && (
                <button
                  type="button"
                  className="iw-btn iw-btn--sm iw-btn--danger"
                  onClick={handleRemoveLogo}
                  disabled={uploadingLogo}
                >
                  Remove Logo
                </button>
              )}
            </div>
          </section>

          <section className="iw-panel">
            <div className="iw-panel-header">
              <h2 className="iw-panel-title">Campus Cover Banner</h2>
            </div>
            <div className="iw-panel-body" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {institute?.coverImage ? (
                <img
                  src={resolveMedia(institute.coverImage)}
                  alt="Institute Cover"
                  style={{
                    width: "100%",
                    height: "140px",
                    borderRadius: "10px",
                    objectFit: "cover",
                    border: "1px solid var(--color-border)",
                  }}
                />
              ) : (
                <div
                  style={{
                    padding: "22px",
                    borderRadius: "10px",
                    background: "#f8fafc",
                    border: "1px dashed var(--color-border)",
                    fontSize: "0.84rem",
                    color: "var(--color-text-subtle)",
                  }}
                >
                  No cover banner uploaded yet.
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadCover}
                disabled={uploadingCover}
              />
              {institute?.coverImage && (
                <button
                  type="button"
                  className="iw-btn iw-btn--sm iw-btn--danger"
                  onClick={handleRemoveCover}
                  disabled={uploadingCover}
                >
                  Remove Cover Banner
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
