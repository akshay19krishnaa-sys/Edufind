const Institute = require("../models/Institute");
const Course = require("../models/Course");
const Application = require("../models/Application");
const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "and", "or", "in", "on", "at",
  "to", "for", "of", "with", "by", "from", "what", "which", "who", "where",
  "when", "how", "can", "could", "would", "should", "do", "does", "did", "me",
  "my", "i", "we", "you", "your", "our", "this", "that", "these", "those",
  "there", "here", "any", "some", "all", "about", "tell", "find", "show",
  "list", "give", "please", "cheaper", "cheapest", "best", "good", "better",
  "compare", "fee", "fees", "cost", "price", "duration", "course", "courses",
  "institute", "institutes", "college", "colleges", "edufind", "status",
  "application", "applications", "apply", "applied", "enroll", "enrolled",
  "enrollment", "available", "offer", "offers", "offering", "details", "more",
]);

const PRIVATE_INTENT_REGEX =
  /\b(my\s+application|my\s+applications|my\s+status|application\s+status|my\s+enrollment|my\s+enrollments|my\s+courses|did\s+i\s+apply|have\s+i\s+applied|my\s+admission|admission\s+status|my\s+profile)\b|(അപേക്ഷ|സ്റ്റാറ്റസ്|എൻ്റെ\s*കോഴ്സ്|എന്റെ\s*കോഴ്സ്)/i;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Extracts meaningful search keywords from the current message and recent history
 * so follow-up questions ("Which one is cheaper?") still match relevant entities.
 */
function extractKeywords(message, history = []) {
  const recentUserText = history
    .slice(-4)
    .map((h) => (typeof h?.content === "string" ? h.content : ""))
    .join(" ");

  const combined = `${message} ${recentUserText}`
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s+#.-]/gu, " ");

  const tokens = combined
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  return Array.from(new Set(tokens)).slice(0, 8);
}

/**
 * Checks whether the user is asking about personal/private student records.
 */
function hasPrivateStudentIntent(message) {
  return PRIVATE_INTENT_REGEX.test(String(message || ""));
}

/**
 * Retrieves matching active/non-suspended institutes using controlled projections.
 */
async function retrieveRelevantInstitutes(keywords) {
  const baseFilter = {
    isActive: true,
    status: { $ne: "suspended" },
  };

  let institutes = [];

  if (keywords.length > 0) {
    const regexes = keywords.map((kw) => new RegExp(escapeRegex(kw), "i"));
    institutes = await Institute.find({
      ...baseFilter,
      $or: [
        { name: { $in: regexes } },
        { location: { $in: regexes } },
        { description: { $in: regexes } },
        { courses: { $in: regexes } },
      ],
    })
      .select("name description location courses fees duration isVerified isFeatured rating reviewCount")
      .sort({ isVerified: -1, isFeatured: -1, rating: -1 })
      .limit(8)
      .lean();
  }

  // Also include top verified/featured institutes if keyword match was sparse
  if (institutes.length < 4) {
    const existingIds = new Set(institutes.map((i) => i._id.toString()));
    const topInstitutes = await Institute.find(baseFilter)
      .select("name description location courses fees duration isVerified isFeatured rating reviewCount")
      .sort({ isVerified: -1, isFeatured: -1, rating: -1 })
      .limit(6)
      .lean();

    for (const inst of topInstitutes) {
      if (!existingIds.has(inst._id.toString()) && institutes.length < 8) {
        institutes.push(inst);
      }
    }
  }

  return institutes.map((inst) => ({
    id: inst._id.toString(),
    name: inst.name,
    location: inst.location,
    description: (inst.description || "").slice(0, 260),
    listedCourses: Array.isArray(inst.courses) ? inst.courses.slice(0, 8) : [],
    typicalFeesINR: inst.fees,
    typicalDuration: inst.duration,
    isVerified: Boolean(inst.isVerified),
    rating: Number(inst.rating || 0),
    reviewCount: Number(inst.reviewCount || 0),
  }));
}

/**
 * Retrieves matching published courses and populates their active institutes.
 */
async function retrieveRelevantCourses(keywords) {
  const baseFilter = { status: "published" };
  let courses = [];

  if (keywords.length > 0) {
    const regexes = keywords.map((kw) => new RegExp(escapeRegex(kw), "i"));

    // Also match courses belonging to institutes whose name or location matches
    const matchingInstIds = await Institute.find({
      isActive: true,
      status: { $ne: "suspended" },
      $or: [{ name: { $in: regexes } }, { location: { $in: regexes } }],
    })
      .select("_id")
      .limit(10)
      .lean();

    const instIdList = matchingInstIds.map((i) => i._id);

    courses = await Course.find({
      ...baseFilter,
      $or: [
        { title: { $in: regexes } },
        { category: { $in: regexes } },
        { description: { $in: regexes } },
        { mode: { $in: regexes } },
        { level: { $in: regexes } },
        ...(instIdList.length > 0 ? [{ institute: { $in: instIdList } }] : []),
      ],
    })
      .populate("institute", "name location isVerified isActive status")
      .select("title description category fees duration level mode institute")
      .sort({ fees: 1 })
      .limit(10)
      .lean();
  }

  // Fallback to popular published courses if no specific keyword matched
  if (courses.length === 0) {
    courses = await Course.find(baseFilter)
      .populate("institute", "name location isVerified isActive status")
      .select("title description category fees duration level mode institute")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();
  }

  return courses
    .filter((c) => c.institute && c.institute.isActive !== false && c.institute.status !== "suspended")
    .map((c) => ({
      id: c._id.toString(),
      title: c.title,
      category: c.category,
      feesINR: Number(c.fees || 0),
      duration: c.duration || "Flexible",
      level: c.level || "All Levels",
      mode: c.mode || "Offline",
      description: (c.description || "").slice(0, 220),
      instituteName: c.institute.name,
      instituteLocation: c.institute.location,
      instituteVerified: Boolean(c.institute.isVerified),
    }));
}

/**
 * Retrieves ONLY the authenticated student's own applications and enrollments.
 * Identity is derived strictly from the verified JWT user object.
 */
async function retrieveStudentPrivateContext(studentId) {
  const [student, applications, enrollments] = await Promise.all([
    Student.findById(studentId).select("name qualification").lean(),
    Application.find({ student: studentId })
      .populate("institute", "name location")
      .populate("courseId", "title fees duration mode")
      .select("course status decisionNotes decisionDate createdAt institute courseId")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Enrollment.find({ student: studentId })
      .select("enrollmentId courseTitle instituteName amount currency enrollmentStatus paymentStatus enrollmentDate")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  if (!student) {
    return null;
  }

  return {
    studentFirstName: (student.name || "Student").split(" ")[0],
    qualification: student.qualification || "Not specified",
    applications: applications.map((app) => ({
      courseTitle: app.courseId?.title || app.course || "General Admission",
      instituteName: app.institute?.name || "Institute",
      instituteLocation: app.institute?.location || "",
      status: app.status,
      decisionNotes: app.decisionNotes || "",
      appliedAt: app.createdAt ? new Date(app.createdAt).toISOString().split("T")[0] : "",
      courseFeesINR: app.courseId?.fees ?? null,
    })),
    enrollments: enrollments.map((enr) => ({
      enrollmentId: enr.enrollmentId,
      courseTitle: enr.courseTitle,
      instituteName: enr.instituteName,
      amountINR: enr.amount,
      enrollmentStatus: enr.enrollmentStatus,
      paymentStatus: enr.paymentStatus,
      enrolledAt: enr.enrollmentDate ? new Date(enr.enrollmentDate).toISOString().split("T")[0] : "",
    })),
  };
}

/**
 * Builds complete grounded context from MongoDB for the AI assistant.
 */
async function buildChatContext({ message, history, user }) {
  const keywords = extractKeywords(message, history);
  const privateIntent = hasPrivateStudentIntent(message);

  const [institutes, courses] = await Promise.all([
    retrieveRelevantInstitutes(keywords),
    retrieveRelevantCourses(keywords),
  ]);

  let studentContext = null;
  let authRequiredForPrivateData = false;

  if (user && user.role === "student" && user.id) {
    if (privateIntent) {
      studentContext = await retrieveStudentPrivateContext(user.id);
    }
  } else if (privateIntent) {
    authRequiredForPrivateData = true;
  }

  return {
    institutes,
    courses,
    studentContext,
    authRequiredForPrivateData,
    isAuthenticatedStudent: Boolean(user && user.role === "student"),
  };
}

module.exports = {
  buildChatContext,
  hasPrivateStudentIntent,
};
