import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useInstituteAuth } from "../../context/InstituteAuthContext";
import "../../styles/InstituteDashboard.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

/* ── Inline SVG icons ── */
const Icon = {
  verified: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13.333 4L6 11.333 2.667 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  pending: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M8 5v3.5l2 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  ),
  location: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 1.5C5.515 1.5 3.5 3.515 3.5 6c0 3.375 4.5 8.5 4.5 8.5s4.5-5.125 4.5-8.5c0-2.485-2.015-4.5-4.5-4.5z" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  ),
  logout: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3M11 11l3-3-3-3M14 8H6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  edit: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M11.5 2.5a1.414 1.414 0 012 2L4.5 13.5H2v-2.5L11.5 2.5z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  external: (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M12 9v4a1 1 0 01-1 1H3a1 1 0 01-1-1V5a1 1 0 011-1h4M9 2h5v5M6.5 9.5L14 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M8 7v4M8 5.25v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5l3.5 3.5 6.5-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  cross: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  user: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2.5 14c0-3.038 2.462-5.5 5.5-5.5s5.5 2.462 5.5 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  email: (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="3" width="12" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M1 4l6 4 6-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  ),
  phone: (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M9.5 12.5c-4.4 0-8-3.6-8-8 0-.5.4-.9.9-1.3l1.2-.8c.4-.3.9-.1 1.1.3l.8 1.8c.2.4 0 .9-.4 1.1l-.6.4c.5 1.3 1.5 2.3 2.8 2.8l.4-.6c.3-.4.8-.6 1.1-.4l1.8.8c.4.2.6.7.3 1.1l-.8 1.2c-.4.5-.8.9-1.3.9-.1-.3-.3-.3-.3-.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    </svg>
  ),
  plus: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  trash: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 4h11M5.5 4V2.5a1 1 0 011-1h3a1 1 0 011 1V4M13 4v9.5a1.5 1.5 0 01-1.5 1.5h-7A1.5 1.5 0 013 13.5V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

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
const COURSE_MODES = ["Offline", "Online", "Hybrid"];

function formatFees(val) {
  if (val == null || val === "") return "Not specified";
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

function formatDate(dateString) {
  if (!dateString) return "";
  const d = new Date(dateString);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function InstituteDashboard() {
  const navigate = useNavigate();
  const { institute, token, logout, updateInstitute } = useInstituteAuth();

  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saveError, setSaveError] = useState("");
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    location: "",
    fees: "",
    duration: "",
    contactPhone: "",
    image: "",
    logo: "",
    logoPublicId: "",
    coverImage: "",
    coverImagePublicId: "",
    courses: [""],
  });

  // Image upload states
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState("");
  const [logoUploadSuccess, setLogoUploadSuccess] = useState("");

  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState("");
  const [coverUploadSuccess, setCoverUploadSuccess] = useState("");

  const [uploadingCourseImg, setUploadingCourseImg] = useState(false);
  const [courseImgError, setCourseImgError] = useState("");

  const resolveImageUrl = (img) => {
    if (!img) return null;
    if (img.startsWith("blob:") || img.startsWith("http://") || img.startsWith("https://")) return img;
    return `${API_BASE}/${img.replace(/^\//, "")}`;
  };

  // Applications state
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [appsError, setAppsError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingAppId, setUpdatingAppId] = useState(null);

  // Courses state
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [coursesError, setCoursesError] = useState(null);
  const [courseStatusFilter, setCourseStatusFilter] = useState("all");
  const [courseSearch, setCourseSearch] = useState("");
  const [updatingCourseId, setUpdatingCourseId] = useState(null);

  // Course Add/Edit modal state
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: "",
    description: "",
    category: "General",
    level: "All Levels",
    mode: "Offline",
    fees: "",
    duration: "",
    status: "published",
    image: "",
    imagePublicId: "",
  });
  const [courseFormError, setCourseFormError] = useState("");
  const [savingCourse, setSavingCourse] = useState(false);

  // Sync edit form from current institute
  const resetEditForm = useCallback(() => {
    if (institute) {
      setEditForm({
        name: institute.name || "",
        description: institute.description || "",
        location: institute.location || "",
        fees: institute.fees !== undefined ? String(institute.fees) : "",
        duration: institute.duration || "",
        contactPhone: institute.contactPhone || "",
        image: institute.image || "",
        logo: institute.logo || "",
        logoPublicId: institute.logoPublicId || "",
        coverImage: institute.coverImage || "",
        coverImagePublicId: institute.coverImagePublicId || "",
        courses: Array.isArray(institute.courses) && institute.courses.length > 0
          ? [...institute.courses]
          : [""],
      });
    }
  }, [institute]);

  // Fetch fresh profile on mount
  useEffect(() => {
    let isMounted = true;
    async function loadFreshProfile() {
      if (!token) return;
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/institutes/me/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate("/institute/login", { replace: true });
          return;
        }

        if (res.ok) {
          const data = await res.json();
          if (data.institute && isMounted) {
            updateInstitute(data.institute);
          }
        }
      } catch (err) {
        console.error("Failed to refresh institute profile:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadFreshProfile();
    return () => { isMounted = false; };
  }, [token, logout, navigate, updateInstitute]);

  // Fetch received applications
  const fetchApplications = useCallback(async () => {
    if (!token) return;
    setLoadingApps(true);
    setAppsError(null);

    try {
      const res = await fetch(`${API_BASE}/api/applications/institute`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate("/institute/login", { replace: true });
        return;
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch applications (${res.status})`);
      }

      const data = await res.json();
      setApplications(Array.isArray(data.applications) ? data.applications : []);
    } catch (err) {
      setAppsError(err.message || "Failed to load admission applications");
    } finally {
      setLoadingApps(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Fetch institute courses
  const fetchMyCourses = useCallback(async () => {
    if (!token) return;
    setLoadingCourses(true);
    setCoursesError(null);
    try {
      const res = await fetch(`${API_BASE}/api/courses/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate("/institute/login", { replace: true });
        return;
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch courses (${res.status})`);
      }

      const data = await res.json();
      setCourses(Array.isArray(data.courses) ? data.courses : []);
    } catch (err) {
      setCoursesError(err.message || "Failed to load courses");
    } finally {
      setLoadingCourses(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchMyCourses();
  }, [fetchMyCourses]);

  // Course Add/Edit modal handlers
  const handleOpenAddCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: "",
      description: "",
      category: "General",
      level: "All Levels",
      mode: "Offline",
      fees: "",
      duration: "",
      status: "published",
      image: "",
      imagePublicId: "",
    });
    setCourseFormError("");
    setCourseImgError("");
    setCourseModalOpen(true);
  };

  const handleOpenEditCourse = (course) => {
    setEditingCourse(course);
    setCourseForm({
      title: course.title || "",
      description: course.description || "",
      category: course.category || "General",
      level: course.level || "All Levels",
      mode: course.mode || "Offline",
      fees: course.fees !== undefined ? String(course.fees) : "",
      duration: course.duration || "",
      status: course.status || "published",
      image: course.image || "",
      imagePublicId: course.imagePublicId || "",
    });
    setCourseFormError("");
    setCourseImgError("");
    setCourseModalOpen(true);
  };

  // Image upload helpers and handlers
  const validateImageFile = (file) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      return "Invalid file format. Please upload a JPEG, PNG, or WebP image.";
    }
    if (file.size > 5 * 1024 * 1024) {
      return "File is too large. Maximum allowed size is 5 MB.";
    }
    return null;
  };

  const handleUploadLogoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const error = validateImageFile(file);
    if (error) {
      setLogoUploadError(error);
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setEditForm((prev) => ({ ...prev, logo: localPreview }));
    setUploadingLogo(true);
    setLogoUploadError("");
    setLogoUploadSuccess("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`${API_BASE}/api/upload/institute/logo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to upload logo");
      }

      updateInstitute(data.institute);
      setEditForm((prev) => ({
        ...prev,
        logo: data.logo,
        logoPublicId: data.logoPublicId || "",
        image: data.institute.image || data.logo,
      }));
      setLogoUploadSuccess("Logo uploaded successfully!");
      setTimeout(() => setLogoUploadSuccess(""), 3000);
    } catch (err) {
      setLogoUploadError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleRemoveLogo = async () => {
    if (!window.confirm("Are you sure you want to remove your institute logo?")) return;

    setUploadingLogo(true);
    setLogoUploadError("");
    try {
      const res = await fetch(`${API_BASE}/api/upload/institute/logo`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to remove logo");
      }

      updateInstitute(data.institute);
      setEditForm((prev) => ({
        ...prev,
        logo: "",
        logoPublicId: "",
        image: data.institute.image || "",
      }));
      setLogoUploadSuccess("Logo removed successfully.");
      setTimeout(() => setLogoUploadSuccess(""), 3000);
    } catch (err) {
      setLogoUploadError(err.message || "Failed to remove logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleUploadCoverFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const error = validateImageFile(file);
    if (error) {
      setCoverUploadError(error);
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setEditForm((prev) => ({ ...prev, coverImage: localPreview }));
    setUploadingCover(true);
    setCoverUploadError("");
    setCoverUploadSuccess("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`${API_BASE}/api/upload/institute/cover`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to upload banner");
      }

      updateInstitute(data.institute);
      setEditForm((prev) => ({
        ...prev,
        coverImage: data.coverImage,
        coverImagePublicId: data.coverImagePublicId || "",
        image: data.coverImage,
      }));
      setCoverUploadSuccess("Banner uploaded successfully!");
      setTimeout(() => setCoverUploadSuccess(""), 3000);
    } catch (err) {
      setCoverUploadError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleRemoveCover = async () => {
    if (!window.confirm("Are you sure you want to remove your cover banner?")) return;

    setUploadingCover(true);
    setCoverUploadError("");
    try {
      const res = await fetch(`${API_BASE}/api/upload/institute/cover`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to remove banner");
      }

      updateInstitute(data.institute);
      setEditForm((prev) => ({
        ...prev,
        coverImage: "",
        coverImagePublicId: "",
        image: data.institute.image || "",
      }));
      setCoverUploadSuccess("Banner removed successfully.");
      setTimeout(() => setCoverUploadSuccess(""), 3000);
    } catch (err) {
      setCoverUploadError(err.message || "Failed to remove banner.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCourseImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const error = validateImageFile(file);
    if (error) {
      setCourseImgError(error);
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setCourseForm((prev) => ({ ...prev, image: localPreview }));
    setUploadingCourseImg(true);
    setCourseImgError("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`${API_BASE}/api/upload/course-image`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to upload course image");
      }

      setCourseForm((prev) => ({
        ...prev,
        image: data.imageUrl,
        imagePublicId: data.imagePublicId || "",
      }));
    } catch (err) {
      setCourseImgError(err.message || "Failed to upload course image.");
    } finally {
      setUploadingCourseImg(false);
      e.target.value = "";
    }
  };

  const handleRemoveCourseImage = () => {
    setCourseForm((prev) => ({ ...prev, image: "", imagePublicId: "" }));
  };

  const handleCourseFormChange = (e) => {
    const { name, value } = e.target;
    setCourseForm((prev) => ({ ...prev, [name]: value }));
    setCourseFormError("");
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!courseForm.title.trim()) {
      setCourseFormError("Course title is required");
      return;
    }

    const parsedFees = Number(courseForm.fees);
    if (isNaN(parsedFees) || parsedFees < 0) {
      setCourseFormError("Tuition fees must be a valid non-negative number");
      return;
    }

    setSavingCourse(true);
    setCourseFormError("");

    try {
      const url = editingCourse
        ? `${API_BASE}/api/courses/${editingCourse._id}`
        : `${API_BASE}/api/courses`;
      const method = editingCourse ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: courseForm.title.trim(),
          description: courseForm.description.trim(),
          category: courseForm.category,
          level: courseForm.level,
          mode: courseForm.mode,
          fees: parsedFees,
          duration: courseForm.duration.trim() || "Flexible",
          status: courseForm.status,
          image: courseForm.image || "",
          imagePublicId: courseForm.imagePublicId || "",
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || `Failed to save course (${res.status})`);
      }

      setCourseModalOpen(false);
      fetchMyCourses();
    } catch (err) {
      setCourseFormError(err.message || "Failed to save course. Please try again.");
    } finally {
      setSavingCourse(false);
    }
  };

  const handleToggleCourseStatus = async (course) => {
    const newStatus = course.status === "published" ? "draft" : "published";
    setUpdatingCourseId(course._id);

    try {
      const res = await fetch(`${API_BASE}/api/courses/${course._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Failed to update course status");
        return;
      }

      setCourses((prev) =>
        prev.map((c) => (c._id === course._id ? { ...c, status: newStatus } : c))
      );
    } catch (err) {
      alert("Failed to update course status. Please try again.");
    } finally {
      setUpdatingCourseId(null);
    }
  };

  const handleDeleteCourse = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${course.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setUpdatingCourseId(course._id);
    try {
      const res = await fetch(`${API_BASE}/api/courses/${course._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Failed to delete course");
        return;
      }

      setCourses((prev) => prev.filter((c) => c._id !== course._id));
    } catch (err) {
      alert("Failed to delete course. Please try again.");
    } finally {
      setUpdatingCourseId(null);
    }
  };

  useEffect(() => {
    resetEditForm();
  }, [resetEditForm]);

  const handleLogout = () => {
    logout();
    navigate("/institute/login", { replace: true });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
    setSaveError("");
    setSaveSuccess("");
  };

  const handleCourseChange = (index, value) => {
    setEditForm((prev) => {
      const next = [...prev.courses];
      next[index] = value;
      return { ...prev, courses: next };
    });
  };

  const addCourse = () => {
    setEditForm((prev) => ({ ...prev, courses: [...prev.courses, ""] }));
  };

  const removeCourse = (index) => {
    setEditForm((prev) => {
      if (prev.courses.length <= 1) return { ...prev, courses: [""] };
      return {
        ...prev,
        courses: prev.courses.filter((_, i) => i !== index),
      };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveError("");
    setSaveSuccess("");

    if (!editForm.name.trim()) {
      setSaveError("Institute name is required");
      return;
    }
    if (!editForm.description.trim()) {
      setSaveError("Description is required");
      return;
    }
    if (!editForm.location.trim()) {
      setSaveError("Location is required");
      return;
    }

    const sanitisedCourses = editForm.courses
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const payload = {
      name: editForm.name.trim(),
      description: editForm.description.trim(),
      location: editForm.location.trim(),
      fees: Number(editForm.fees) || 0,
      duration: editForm.duration.trim(),
      contactPhone: editForm.contactPhone.trim(),
      image: editForm.image.trim(),
      logo: editForm.logo ? editForm.logo.trim() : "",
      logoPublicId: editForm.logoPublicId ? editForm.logoPublicId.trim() : "",
      coverImage: editForm.coverImage ? editForm.coverImage.trim() : "",
      coverImagePublicId: editForm.coverImagePublicId ? editForm.coverImagePublicId.trim() : "",
      courses: sanitisedCourses,
    };

    try {
      const res = await fetch(`${API_BASE}/api/institutes/me/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.message || "Failed to update profile");
        return;
      }

      updateInstitute(data.institute);
      setSaveSuccess("Profile updated successfully!");
      setTimeout(() => {
        setEditing(false);
        setSaveSuccess("");
      }, 1000);
    } catch {
      setSaveError("Unable to reach the server. Please try again.");
    }
  };

  // Accept or Reject application
  const handleUpdateApplicationStatus = async (appId, newStatus) => {
    if (!token || !appId) return;

    let decisionNotes = "";
    if (newStatus === "accepted") {
      const promptNote = window.prompt("Optional message or welcome instructions for the applicant:", "Your application has been reviewed and accepted!");
      if (promptNote !== null) decisionNotes = promptNote;
    } else if (newStatus === "rejected") {
      const promptNote = window.prompt("Optional reason or feedback for rejection:", "Thank you for applying. Currently, we are unable to accept your application.");
      if (promptNote !== null) decisionNotes = promptNote;
    }

    setUpdatingAppId(appId);

    try {
      const res = await fetch(`${API_BASE}/api/applications/${appId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: newStatus,
          decisionNotes,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        alert(data.message || "Failed to update application status");
        return;
      }

      // Update state locally
      setApplications((prev) =>
        prev.map((app) => (app._id === appId ? { ...app, ...data.application } : app))
      );
    } catch (err) {
      alert("Failed to update status. Please try again.");
    } finally {
      setUpdatingAppId(null);
    }
  };

  const initials = getInitials(institute?.name || "Institute");
  const isVerified = Boolean(institute?.isVerified);

  // Filtered applications
  const filteredApps = applications.filter((app) => {
    if (statusFilter === "all") return true;
    return app.status === statusFilter;
  });

  const pendingCount = applications.filter((a) => a.status === "pending").length;
  const acceptedCount = applications.filter((a) => a.status === "accepted").length;
  const rejectedCount = applications.filter((a) => a.status === "rejected").length;

  // Filtered courses & counts
  const publishedCoursesCount = courses.filter((c) => c.status === "published").length;
  const draftCoursesCount = courses.filter((c) => c.status === "draft").length;

  const filteredCourses = courses.filter((c) => {
    if (courseStatusFilter !== "all" && c.status !== courseStatusFilter) {
      return false;
    }
    if (courseSearch.trim()) {
      const q = courseSearch.toLowerCase();
      const titleMatch = (c.title || "").toLowerCase().includes(q);
      const categoryMatch = (c.category || "").toLowerCase().includes(q);
      const descMatch = (c.description || "").toLowerCase().includes(q);
      return titleMatch || categoryMatch || descMatch;
    }
    return true;
  });

  return (
    <div className="id-shell">
      {/* ── Navbar ── */}
      <header className="id-navbar">
        <div className="id-navbar-inner">
          <Link to="/" className="id-brand" aria-label="EduFind Home">
            <img
              src="/images/edufind-logo-clean.png"
              alt="EduFind"
              className="id-brand-logo"
            />
            <span className="id-brand-tag">Partner Portal</span>
          </Link>

          <div className="id-nav-actions">
            {institute?._id && (
              <Link
                to={`/institutes/${institute._id}`}
                className="id-public-link"
                target="_blank"
                rel="noreferrer"
                title="Preview public profile"
              >
                Public Page {Icon.external}
              </Link>
            )}
            <button
              type="button"
              id="institute-logout-btn"
              className="id-logout-btn"
              onClick={handleLogout}
              aria-label="Logout from institute dashboard"
            >
              {Icon.logout} Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main className="id-container">
        {/* Verification Status Banner */}
        {!isVerified && (
          <div className="id-verification-banner id-verification-banner--pending" role="note">
            {Icon.info}
            <div>
              <strong>Profile Pending Verification:</strong> Your institute profile is currently under review by the EduFind team.
              Prospective students can view self-reported courses and fees. Platform verification is administered exclusively by EduFind and cannot be modified by institutes.
            </div>
          </div>
        )}

        {/* ── Hero Profile Card ── */}
        <div className="id-hero-card">
          {institute?.coverImage && (
            <div style={{ width: "100%", height: "140px", borderRadius: "8px", overflow: "hidden", marginBottom: "1.25rem" }}>
              <img
                src={resolveImageUrl(institute.coverImage)}
                alt={`${institute?.name || "Institute"} Banner`}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
              />
            </div>
          )}
          <div className="id-hero-main">
            <div className="id-hero-avatar">
              {institute?.logo || institute?.image ? (
                <img
                  src={resolveImageUrl(institute?.logo || institute?.image)}
                  alt={institute?.name || "Institute"}
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              ) : (
                initials
              )}
            </div>

            <div className="id-hero-info">
              <div className="id-hero-title-row">
                <h1 className="id-institute-name">{institute?.name || "Institute"}</h1>
                {isVerified ? (
                  <span className="id-badge id-badge--verified">
                    {Icon.verified} Verified Partner
                  </span>
                ) : (
                  <span className="id-badge id-badge--pending">
                    {Icon.pending} Pending Verification
                  </span>
                )}
              </div>

              {institute?.location && (
                <span className="id-hero-location">
                  {Icon.location} {institute.location}
                </span>
              )}

              {institute?.description && (
                <p className="id-hero-desc">{institute.description}</p>
              )}
            </div>
          </div>

          <div className="id-hero-actions">
            <button
              type="button"
              id="edit-institute-profile-btn"
              className="id-btn-primary"
              onClick={() => {
                resetEditForm();
                setEditing(true);
              }}
            >
              {Icon.edit} Edit Profile
            </button>
          </div>
        </div>

        {/* ── Quick Metrics Grid ── */}
        <div className="id-grid">
          <div className="id-card">
            <p className="id-card-label">Applications Received</p>
            <p className="id-card-value">{applications.length}</p>
            <p className="id-card-sub">
              {pendingCount > 0 ? `${pendingCount} pending review` : "All reviewed"}
            </p>
          </div>

          <div className="id-card">
            <p className="id-card-label">Programs Offered</p>
            <p className="id-card-value">
              {courses.length > 0 ? courses.length : (institute?.courses?.length || 0)}
            </p>
            <p className="id-card-sub">
              {courses.length > 0
                ? `${publishedCoursesCount} published, ${draftCoursesCount} drafts`
                : "Active training tracks"}
            </p>
          </div>

          <div className="id-card">
            <p className="id-card-label">Estimated Fees</p>
            <p className="id-card-value">{formatFees(institute?.fees)}</p>
            <p className="id-card-sub">Base course pricing</p>
          </div>

          <div className="id-card">
            <p className="id-card-label">Typical Duration</p>
            <p className="id-card-value">{institute?.duration || "Not specified"}</p>
            <p className="id-card-sub">Program timeline</p>
          </div>
        </div>

        {/* ── Applications Section (Requirement 10) ── */}
        <section className="id-section-card" aria-labelledby="applications-heading">
          <div className="id-section-header id-section-header-actions">
            <div>
              <h2 id="applications-heading" className="id-section-title">
                Student Admission Applications
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                Review prospective student applications and update admission status.
              </p>
            </div>

            {/* Filter pills */}
            <div className="id-filter-pills" role="tablist" aria-label="Application status filters">
              <button
                type="button"
                className={`id-filter-pill ${statusFilter === "all" ? "id-filter-pill--active" : ""}`}
                onClick={() => setStatusFilter("all")}
              >
                All ({applications.length})
              </button>
              <button
                type="button"
                className={`id-filter-pill ${statusFilter === "pending" ? "id-filter-pill--active" : ""}`}
                onClick={() => setStatusFilter("pending")}
              >
                Pending ({pendingCount})
              </button>
              <button
                type="button"
                className={`id-filter-pill ${statusFilter === "accepted" ? "id-filter-pill--active" : ""}`}
                onClick={() => setStatusFilter("accepted")}
              >
                Accepted ({acceptedCount})
              </button>
              <button
                type="button"
                className={`id-filter-pill ${statusFilter === "rejected" ? "id-filter-pill--active" : ""}`}
                onClick={() => setStatusFilter("rejected")}
              >
                Rejected ({rejectedCount})
              </button>
            </div>
          </div>

          {loadingApps ? (
            <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#64748b" }}>
              <p>Loading received applications...</p>
            </div>
          ) : appsError ? (
            <div className="id-apps-error" role="alert">
              <span>{appsError}</span>
              <button
                type="button"
                className="id-btn-secondary"
                onClick={fetchApplications}
              >
                Retry
              </button>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="id-apps-empty">
              <p style={{ margin: "0 0 0.5rem", fontWeight: "600", color: "#1e293b" }}>
                {statusFilter === "all"
                  ? "No admission applications received yet."
                  : `No applications with status "${statusFilter}".`}
              </p>
              <p style={{ margin: 0, fontSize: "0.85rem" }}>
                When prospective students apply to your institute from their EduFind account, their profiles will appear here for evaluation.
              </p>
            </div>
          ) : (
            <div className="id-apps-container">
              {filteredApps.map((app) => {
                const studentData = app.student || {};
                const studentName = app.fullName || studentData.name || "Student Applicant";
                const studentEmail = app.email || studentData.email || "";
                const studentPhone = app.phone || studentData.phone || "";
                const studentQualification = app.qualification || studentData.qualification || "Not specified";
                const studentGender = studentData.gender || "Not specified";
                const av = getInitials(studentName);
                const isUpdating = updatingAppId === app._id;

                return (
                  <article key={app._id} className="id-app-item">
                    <div className="id-app-item-top">
                      <div className="id-app-applicant">
                        <div className="id-app-avatar">{av}</div>
                        <div>
                          <h3 className="id-app-name">{studentName}</h3>
                          <div className="id-app-meta">
                            {studentEmail && (
                              <span>
                                {Icon.email} <a href={`mailto:${studentEmail}`}>{studentEmail}</a>
                              </span>
                            )}
                            {studentPhone && (
                              <span>
                                {Icon.phone} <a href={`tel:${studentPhone}`}>{studentPhone}</a>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className={`id-status-badge id-status-badge--${app.status}`}>
                        {app.status === "pending" && "Pending Review"}
                        {app.status === "accepted" && "Accepted"}
                        {app.status === "rejected" && "Rejected"}
                      </span>
                    </div>

                    <div className="id-app-grid">
                      <div className="id-app-field">
                        Applied Course:
                        <strong>
                          {app.courseId?.title ? (
                            app.courseId._id ? (
                              <Link
                                to={`/courses/${app.courseId._id}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: "inherit", textDecoration: "underline" }}
                                title="Open course details in new tab"
                              >
                                {app.courseId.title} ↗
                              </Link>
                            ) : (
                              app.courseId.title
                            )
                          ) : (
                            app.course || "General Admission"
                          )}
                        </strong>
                        {app.courseId?.mode && (
                          <span style={{ fontSize: "0.75rem", color: "#64748b", marginLeft: "0.4rem" }}>
                            ({app.courseId.mode} • {app.courseId.level || "All Levels"})
                          </span>
                        )}
                      </div>
                      <div className="id-app-field">
                        Highest Qualification:
                        <strong>{studentQualification}</strong>
                      </div>
                      <div className="id-app-field">
                        Gender:
                        <strong>{studentGender}</strong>
                      </div>
                      <div className="id-app-field">
                        Date Submitted:
                        <strong>{formatDate(app.createdAt)}</strong>
                      </div>
                    </div>

                    {app.statement && (
                      <div className="id-app-statement">
                        <strong>Applicant Statement:</strong> &ldquo;{app.statement}&rdquo;
                      </div>
                    )}

                    {app.decisionNotes && (
                      <div style={{ fontSize: "0.825rem", color: "#475569", background: "#f8fafc", padding: "0.5rem 0.75rem", borderRadius: "6px" }}>
                        <strong>Institute Note on File:</strong> {app.decisionNotes} {app.decisionDate && `(${formatDate(app.decisionDate)})`}
                      </div>
                    )}

                    {app.overrideReason && (
                      <div style={{ fontSize: "0.825rem", color: "#0369a1", background: "#e0f2fe", padding: "0.5rem 0.75rem", borderRadius: "6px" }}>
                        <strong>Administrative Status Override:</strong> {app.overrideReason}
                      </div>
                    )}

                    <div className="id-app-actions">
                      <span style={{ fontSize: "0.8rem", color: "#64748b", marginRight: "auto" }}>
                        Change status:
                      </span>

                      <button
                        type="button"
                        className="id-btn-accept"
                        disabled={isUpdating || app.status === "accepted"}
                        onClick={() => handleUpdateApplicationStatus(app._id, "accepted")}
                        title="Accept this student application"
                      >
                        {Icon.check} {app.status === "accepted" ? "Accepted" : "Accept"}
                      </button>

                      <button
                        type="button"
                        className="id-btn-reject"
                        disabled={isUpdating || app.status === "rejected"}
                        onClick={() => handleUpdateApplicationStatus(app._id, "rejected")}
                        title="Reject this student application"
                      >
                        {Icon.cross} {app.status === "rejected" ? "Rejected" : "Reject"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Course Management Section ── */}
        <section className="id-section-card" aria-labelledby="courses-management-heading">
          <div className="id-course-management-header">
            <div>
              <h2 id="courses-management-heading" className="id-section-title">
                Course &amp; Program Management
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                Create, edit, publish, and manage your institute's accredited academic and skill development programs.
              </p>
            </div>

            <div className="id-course-controls">
              <button
                type="button"
                id="add-course-btn"
                className="id-btn-add-course"
                onClick={handleOpenAddCourse}
              >
                {Icon.plus} Add New Course
              </button>
            </div>
          </div>

          {/* Filter Pills & Search */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem", paddingBottom: "1rem", borderBottom: "1px solid #f1f5f9" }}>
            <div className="id-filter-pills" role="tablist" aria-label="Course status filter">
              <button
                type="button"
                className={`id-filter-pill ${courseStatusFilter === "all" ? "id-filter-pill--active" : ""}`}
                onClick={() => setCourseStatusFilter("all")}
              >
                All Courses ({courses.length})
              </button>
              <button
                type="button"
                className={`id-filter-pill ${courseStatusFilter === "published" ? "id-filter-pill--active" : ""}`}
                onClick={() => setCourseStatusFilter("published")}
              >
                Published ({publishedCoursesCount})
              </button>
              <button
                type="button"
                className={`id-filter-pill ${courseStatusFilter === "draft" ? "id-filter-pill--active" : ""}`}
                onClick={() => setCourseStatusFilter("draft")}
              >
                Drafts ({draftCoursesCount})
              </button>
            </div>

            <div style={{ position: "relative", minWidth: "14rem" }}>
              <input
                type="search"
                className="inst-search"
                style={{ padding: "0.45rem 0.85rem", fontSize: "0.85rem", width: "100%", borderRadius: "6px" }}
                placeholder="Search courses..."
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                aria-label="Search my courses"
              />
            </div>
          </div>

          {/* Loading */}
          {loadingCourses ? (
            <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#64748b" }}>
              <p>Loading course catalogue...</p>
            </div>
          ) : coursesError ? (
            <div className="id-apps-error" role="alert">
              <span>{coursesError}</span>
              <button
                type="button"
                className="id-btn-secondary"
                onClick={fetchMyCourses}
              >
                Retry
              </button>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="id-apps-empty">
              <p style={{ margin: "0 0 0.5rem", fontWeight: "600", color: "#1e293b" }}>
                {courses.length === 0
                  ? "No courses added yet."
                  : `No courses found matching "${courseSearch || courseStatusFilter}".`}
              </p>
              <p style={{ margin: "0 0 1.25rem 0", fontSize: "0.85rem" }}>
                {courses.length === 0
                  ? "Create your first training course or program track so students can discover it on EduFind and apply for admission."
                  : "Try clearing search keywords or switching filters."}
              </p>
              {courses.length === 0 ? (
                <button
                  type="button"
                  className="id-btn-add-course"
                  onClick={handleOpenAddCourse}
                >
                  {Icon.plus} Create Your First Course
                </button>
              ) : (
                <button
                  type="button"
                  className="id-btn-secondary"
                  onClick={() => {
                    setCourseStatusFilter("all");
                    setCourseSearch("");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="id-courses-grid">
              {filteredCourses.map((c) => {
                const isUpdating = updatingCourseId === c._id;
                const isPublished = c.status === "published";

                return (
                  <article key={c._id} className="id-course-card">
                    {c.image && (
                      <div style={{ width: "100%", height: "130px", borderRadius: "8px", overflow: "hidden", marginBottom: "0.75rem" }}>
                        <img
                          src={resolveImageUrl(c.image)}
                          alt={c.title}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
                        />
                      </div>
                    )}
                    <div className="id-course-card-top">
                      <div>
                        <h3 className="id-course-title">
                          {isPublished ? (
                            <Link to={`/courses/${c._id}`} target="_blank" rel="noreferrer" title="View live public course page">
                              {c.title}
                            </Link>
                          ) : (
                            c.title
                          )}
                        </h3>
                      </div>

                      <span className={`id-course-badge id-course-badge--${c.status || "draft"}`}>
                        {c.status === "published" && "✓ Published"}
                        {c.status === "draft" && "Draft"}
                        {c.status === "pending" && "Pending Review"}
                        {c.status === "rejected" && "Rejected"}
                      </span>
                    </div>

                    <div className="id-course-tags">
                      <span className="id-course-tag id-course-tag--category">
                        {c.category || "General"}
                      </span>
                      <span className="id-course-tag id-course-tag--level">
                        {c.level || "All Levels"}
                      </span>
                      <span className="id-course-tag id-course-tag--mode">
                        {c.mode || "Offline"} Mode
                      </span>
                    </div>

                    {c.description && (
                      <p className="id-course-desc">{c.description}</p>
                    )}

                    <div className="id-course-specs">
                      <div className="id-course-spec-item">
                        <span>Tuition:</span>
                        <strong>{formatFees(c.fees)}</strong>
                      </div>
                      <div className="id-course-spec-item">
                        <span>Duration:</span>
                        <strong>{c.duration || "Flexible"}</strong>
                      </div>
                    </div>

                    <div className="id-course-actions">
                      <button
                        type="button"
                        className="id-btn-edit-course"
                        onClick={() => handleOpenEditCourse(c)}
                        disabled={isUpdating}
                        title="Edit course specifications"
                      >
                        {Icon.edit} Edit
                      </button>

                      <button
                        type="button"
                        className={`id-btn-toggle-status ${
                          isPublished
                            ? "id-btn-toggle-status--unpublish"
                            : "id-btn-toggle-status--publish"
                        }`}
                        onClick={() => handleToggleCourseStatus(c)}
                        disabled={isUpdating}
                        title={isPublished ? "Move course to draft" : "Publish course publicly"}
                      >
                        {isPublished ? "Move to Draft" : "Publish Course"}
                      </button>

                      {isPublished && (
                        <Link
                          to={`/courses/${c._id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="id-btn-view-live"
                          title="Preview public course details"
                        >
                          Public Page {Icon.external}
                        </Link>
                      )}

                      <button
                        type="button"
                        className="id-btn-delete-course"
                        onClick={() => handleDeleteCourse(c)}
                        disabled={isUpdating}
                        title="Delete this course permanently"
                      >
                        {Icon.trash} Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Fallback tags if institute has legacy courses string array */}
          {Array.isArray(institute?.courses) && institute.courses.length > 0 && (
            <div style={{ marginTop: "1.75rem", paddingTop: "1.25rem", borderTop: "1px dashed #cbd5e1" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Registered Offering Tags (From Institute Profile):
              </span>
              <div className="id-courses-wrap" style={{ marginTop: "0.5rem" }}>
                {institute.courses.map((tag, idx) => (
                  <span key={`${tag}-${idx}`} className="id-course-pill">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ── Edit Profile Modal ── */}
      {editing && (
        <div className="id-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-profile-title">
          <div className="id-modal">
            <div className="id-modal-header">
              <h2 id="edit-profile-title" className="id-modal-title">Edit Institute Profile</h2>
              <button
                type="button"
                className="id-modal-close"
                onClick={() => setEditing(false)}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="id-modal-body">
                {saveError && (
                  <p className="auth-alert auth-alert--error" style={{ marginBottom: "1.25rem" }}>
                    {saveError}
                  </p>
                )}
                {saveSuccess && (
                  <p className="auth-alert auth-alert--success" style={{ marginBottom: "1.25rem" }}>
                    {saveSuccess}
                  </p>
                )}

                <div className="id-form-grid">
                  <div className="id-form-field">
                    <label htmlFor="edit-name">Institute Name *</label>
                    <input
                      id="edit-name"
                      name="name"
                      type="text"
                      value={editForm.name}
                      onChange={handleEditChange}
                      required
                    />
                  </div>

                  <div className="id-form-field">
                    <label htmlFor="edit-desc">Description *</label>
                    <textarea
                      id="edit-desc"
                      name="description"
                      rows={3}
                      value={editForm.description}
                      onChange={handleEditChange}
                      required
                    />
                  </div>

                  <div className="id-form-grid id-form-grid-2">
                    <div className="id-form-field">
                      <label htmlFor="edit-loc">Location (City, State) *</label>
                      <input
                        id="edit-loc"
                        name="location"
                        type="text"
                        value={editForm.location}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    <div className="id-form-field">
                      <label htmlFor="edit-fees">Estimated Fees (INR)</label>
                      <input
                        id="edit-fees"
                        name="fees"
                        type="number"
                        min="0"
                        value={editForm.fees}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="id-form-grid id-form-grid-2">
                    <div className="id-form-field">
                      <label htmlFor="edit-dur">Program Duration</label>
                      <input
                        id="edit-dur"
                        name="duration"
                        type="text"
                        placeholder="e.g. 6 Months, 1 Year"
                        value={editForm.duration}
                        onChange={handleEditChange}
                      />
                    </div>

                    <div className="id-form-field">
                      <label htmlFor="edit-phone">Contact Phone</label>
                      <input
                        id="edit-phone"
                        name="contactPhone"
                        type="text"
                        value={editForm.contactPhone}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  {/* Media Uploads: Logo & Cover Banner */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
                    {/* Institute Logo Upload */}
                    <div className="id-upload-card">
                      <h4 className="id-upload-card-title">Institute Logo</h4>
                      <p className="id-upload-card-desc">
                        Official logo displayed across institute cards, search results, and your profile.
                      </p>

                      <div className="id-upload-body">
                        <div className="id-upload-logo-preview">
                          {editForm.logo || editForm.image ? (
                            <img
                              src={resolveImageUrl(editForm.logo || editForm.image)}
                              alt="Institute Logo"
                              onError={(e) => { e.currentTarget.style.display = "none"; }}
                            />
                          ) : (
                            initials
                          )}
                        </div>

                        <div style={{ flex: 1 }}>
                          <div className="id-upload-btn-group">
                            <label className="id-upload-btn-primary" style={{ cursor: uploadingLogo ? "not-allowed" : "pointer" }}>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleUploadLogoFile}
                                disabled={uploadingLogo}
                                style={{ display: "none" }}
                              />
                              {uploadingLogo ? "Uploading..." : "Upload Logo"}
                            </label>

                            {(editForm.logo || editForm.image) && (
                              <button
                                type="button"
                                className="id-upload-btn-danger"
                                onClick={handleRemoveLogo}
                                disabled={uploadingLogo}
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="id-upload-hint">JPEG, PNG, WebP up to 5MB (Square 1:1 recommended)</div>
                          {logoUploadError && <div className="id-upload-msg-error">{logoUploadError}</div>}
                          {logoUploadSuccess && <div className="id-upload-msg-success">{logoUploadSuccess}</div>}
                        </div>
                      </div>
                    </div>

                    {/* Institute Cover Banner Upload */}
                    <div className="id-upload-card">
                      <h4 className="id-upload-card-title">Cover Banner Image</h4>
                      <p className="id-upload-card-desc">
                        Wide banner displayed at the top of your public institute detail page.
                      </p>

                      <div className="id-upload-body">
                        <div className="id-upload-cover-preview">
                          {editForm.coverImage ? (
                            <img
                              src={resolveImageUrl(editForm.coverImage)}
                              alt="Cover Banner"
                              onError={(e) => { e.currentTarget.style.display = "none"; }}
                            />
                          ) : (
                            <span>No banner set</span>
                          )}
                        </div>

                        <div style={{ flex: 1 }}>
                          <div className="id-upload-btn-group">
                            <label className="id-upload-btn-primary" style={{ cursor: uploadingCover ? "not-allowed" : "pointer" }}>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleUploadCoverFile}
                                disabled={uploadingCover}
                                style={{ display: "none" }}
                              />
                              {uploadingCover ? "Uploading..." : "Upload Banner"}
                            </label>

                            {editForm.coverImage && (
                              <button
                                type="button"
                                className="id-upload-btn-danger"
                                onClick={handleRemoveCover}
                                disabled={uploadingCover}
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="id-upload-hint">JPEG, PNG, WebP up to 5MB (Wide landscape banner)</div>
                          {coverUploadError && <div className="id-upload-msg-error">{coverUploadError}</div>}
                          {coverUploadSuccess && <div className="id-upload-msg-success">{coverUploadSuccess}</div>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Course list */}
                  <div className="id-form-field">
                    <label>Offered Courses &amp; Programs</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      {editForm.courses.map((course, idx) => (
                        <div key={idx} style={{ display: "flex", gap: "0.5rem" }}>
                          <input
                            type="text"
                            value={course}
                            placeholder={`Course ${idx + 1}`}
                            onChange={(e) => handleCourseChange(idx, e.target.value)}
                            style={{ flex: 1 }}
                          />
                          <button
                            type="button"
                            className="id-btn-secondary"
                            onClick={() => removeCourse(idx)}
                            style={{ padding: "0.5rem 0.75rem" }}
                            title="Remove course"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="id-btn-secondary"
                        onClick={addCourse}
                        style={{ alignSelf: "flex-start", marginTop: "0.25rem" }}
                      >
                        + Add Course
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="id-modal-footer">
                <button
                  type="button"
                  className="id-btn-secondary"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="id-btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Add / Edit Modal */}
      {courseModalOpen && (
        <div
          className="id-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingCourse) {
              setCourseModalOpen(false);
            }
          }}
        >
          <div
            className="id-modal id-modal-course"
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-modal-title"
          >
            <div className="id-modal-header">
              <div>
                <h3 id="course-modal-title" className="id-modal-title">
                  {editingCourse ? "Edit Course" : "Add New Course"}
                </h3>
                <p className="id-modal-subtitle">
                  {editingCourse
                    ? "Update the details and configuration for this program."
                    : "Fill in the details to publish or draft a new course for students."}
                </p>
              </div>
              <button
                type="button"
                className="id-modal-close"
                onClick={() => !savingCourse && setCourseModalOpen(false)}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveCourse}>
              <div className="id-modal-body">
                {courseFormError && (
                  <div className="id-alert id-alert-error" role="alert">
                    {courseFormError}
                  </div>
                )}

                <div className="id-form-grid">
                  <div className="id-form-field">
                    <label htmlFor="course-title">Course Title *</label>
                    <input
                      id="course-title"
                      name="title"
                      type="text"
                      placeholder="e.g. B.Tech Computer Science & Engineering"
                      value={courseForm.title}
                      onChange={handleCourseFormChange}
                      required
                      disabled={savingCourse}
                    />
                  </div>

                  <div className="id-form-field">
                    <label htmlFor="course-desc">Course Description *</label>
                    <textarea
                      id="course-desc"
                      name="description"
                      rows={3}
                      placeholder="Provide an overview of curriculum, learning outcomes, or eligibility..."
                      value={courseForm.description}
                      onChange={handleCourseFormChange}
                      required
                      disabled={savingCourse}
                    />
                  </div>

                  <div className="id-form-grid id-form-grid-3">
                    <div className="id-form-field">
                      <label htmlFor="course-category">Category *</label>
                      <select
                        id="course-category"
                        name="category"
                        value={courseForm.category}
                        onChange={handleCourseFormChange}
                        disabled={savingCourse}
                      >
                        {COURSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="id-form-field">
                      <label htmlFor="course-level">Level *</label>
                      <select
                        id="course-level"
                        name="level"
                        value={courseForm.level}
                        onChange={handleCourseFormChange}
                        disabled={savingCourse}
                      >
                        {COURSE_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="id-form-field">
                      <label htmlFor="course-mode">Mode of Study *</label>
                      <select
                        id="course-mode"
                        name="mode"
                        value={courseForm.mode}
                        onChange={handleCourseFormChange}
                        disabled={savingCourse}
                      >
                        {COURSE_MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {mode}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="id-form-grid id-form-grid-3">
                    <div className="id-form-field">
                      <label htmlFor="course-duration">Duration *</label>
                      <input
                        id="course-duration"
                        name="duration"
                        type="text"
                        placeholder="e.g. 4 Years or 6 Months"
                        value={courseForm.duration}
                        onChange={handleCourseFormChange}
                        required
                        disabled={savingCourse}
                      />
                    </div>

                    <div className="id-form-field">
                      <label htmlFor="course-fees">Tuition Fees (INR) *</label>
                      <input
                        id="course-fees"
                        name="fees"
                        type="number"
                        min="0"
                        step="100"
                        placeholder="e.g. 85000"
                        value={courseForm.fees}
                        onChange={handleCourseFormChange}
                        required
                        disabled={savingCourse}
                      />
                    </div>

                    <div className="id-form-field">
                      <label htmlFor="course-status">Initial Status</label>
                      <select
                        id="course-status"
                        name="status"
                        value={courseForm.status}
                        onChange={handleCourseFormChange}
                        disabled={savingCourse}
                      >
                        <option value="published">Published (Visible to students)</option>
                        <option value="draft">Draft (Private)</option>
                      </select>
                    </div>

                    {/* Course Thumbnail Image Upload */}
                    <div className="id-form-field" style={{ gridColumn: "1 / -1", marginTop: "0.25rem" }}>
                      <label>Course Thumbnail / Cover Image</label>
                      <div className="id-upload-card" style={{ marginTop: "0.35rem" }}>
                        <div className="id-upload-body">
                          <div className="id-upload-course-preview">
                            {courseForm.image ? (
                              <img
                                src={resolveImageUrl(courseForm.image)}
                                alt="Course preview"
                                onError={(e) => { e.currentTarget.style.display = "none"; }}
                              />
                            ) : (
                              <span>No image uploaded</span>
                            )}
                          </div>

                          <div style={{ flex: 1 }}>
                            <div className="id-upload-btn-group">
                              <label className="id-upload-btn-primary" style={{ cursor: uploadingCourseImg ? "not-allowed" : "pointer" }}>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={handleCourseImageUpload}
                                  disabled={uploadingCourseImg || savingCourse}
                                  style={{ display: "none" }}
                                />
                                {uploadingCourseImg ? "Uploading..." : courseForm.image ? "Change Image" : "Upload Image"}
                              </label>

                              {courseForm.image && (
                                <button
                                  type="button"
                                  className="id-upload-btn-danger"
                                  onClick={handleRemoveCourseImage}
                                  disabled={uploadingCourseImg || savingCourse}
                                >
                                  Remove
                                </button>
                              )}
                            </div>

                            <div className="id-upload-hint">Supported: JPEG, PNG, WebP (Max 5 MB)</div>
                            {courseImgError && <div className="id-upload-msg-error">{courseImgError}</div>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="id-modal-footer">
                <button
                  type="button"
                  className="id-btn-secondary"
                  onClick={() => setCourseModalOpen(false)}
                  disabled={savingCourse}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="id-btn-primary"
                  disabled={savingCourse}
                >
                  {savingCourse
                    ? "Saving..."
                    : editingCourse
                    ? "Update Course"
                    : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default InstituteDashboard;
