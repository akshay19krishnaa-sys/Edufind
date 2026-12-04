import { Route, Routes, Navigate } from "react-router-dom";
import PublicLayout from "./layouts/PublicLayout";
import InstituteAuthLayout from "./layouts/InstituteAuthLayout";
import AdminLayout from "./layouts/AdminLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ExploreInstitutes from "./pages/ExploreInstitutes";
import InstituteDetail from "./pages/InstituteDetail";
import CompareInstitutes from "./pages/CompareInstitutes";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Favorites from "./pages/Favorites";
import NotFound from "./pages/NotFound";
import InstituteLogin from "./pages/institute/InstituteLogin";
import InstituteRegister from "./pages/institute/InstituteRegister";
import InstituteLayout from "./layouts/InstituteLayout";
import InstituteOverview from "./pages/institute/InstituteOverview";
import InstituteCourses from "./pages/institute/InstituteCourses";
import InstituteApplications from "./pages/institute/InstituteApplications";
import InstituteStudents from "./pages/institute/InstituteStudents";
import InstitutePayments from "./pages/institute/InstitutePayments";
import InstituteReviews from "./pages/institute/InstituteReviews";
import InstituteProfile from "./pages/institute/InstituteProfile";
import InstituteSettings from "./pages/institute/InstituteSettings";
import StudentDashboard from "./pages/student/StudentDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

// Admin Pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import InstituteManagement from "./pages/admin/InstituteManagement";
import CourseModeration from "./pages/admin/CourseModeration";
import ApplicationMonitoring from "./pages/admin/ApplicationMonitoring";
import ContentModeration from "./pages/admin/ContentModeration";
import FeaturedInstitutes from "./pages/admin/FeaturedInstitutes";
import TransactionMonitoring from "./pages/admin/TransactionMonitoring";
import ReportsAnalytics from "./pages/admin/ReportsAnalytics";
import PlatformSettings from "./pages/admin/PlatformSettings";
import AuditLogs from "./pages/admin/AuditLogs";

function App() {
  return (
    <Routes>
      {/* Public student and general browsing routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/institutes" element={<ExploreInstitutes />} />
        <Route path="/institutes/:id" element={<InstituteDetail />} />
        <Route path="/compare" element={<CompareInstitutes />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:id" element={<CourseDetail />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Institute auth routes */}
      <Route path="/institute" element={<InstituteAuthLayout />}>
        <Route path="login" element={<InstituteLogin />} />
        <Route path="register" element={<InstituteRegister />} />
      </Route>

      {/* Protected student routes */}
      <Route element={<ProtectedRoute requiredRole="student" />}>
        <Route path="/student/dashboard" element={<StudentDashboard />} />
      </Route>

      {/* Protected institute workspace routes */}
      <Route element={<ProtectedRoute requiredRole="institute" />}>
        <Route path="/institute" element={<InstituteLayout />}>
          <Route path="dashboard" element={<InstituteOverview />} />
          <Route path="overview" element={<InstituteOverview />} />
          <Route path="courses" element={<InstituteCourses />} />
          <Route path="applications" element={<InstituteApplications />} />
          <Route path="students" element={<InstituteStudents />} />
          <Route path="payments" element={<InstitutePayments />} />
          <Route path="reviews" element={<InstituteReviews />} />
          <Route path="profile" element={<InstituteProfile />} />
          <Route path="settings" element={<InstituteSettings />} />
        </Route>
      </Route>

      {/* Public Admin Login route */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected Admin Control Center */}
      <Route path="/admin" element={<ProtectedRoute requiredRole="admin" />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="institutes" element={<InstituteManagement />} />
          <Route path="courses" element={<CourseModeration />} />
          <Route path="applications" element={<ApplicationMonitoring />} />
          <Route path="moderation" element={<ContentModeration />} />
          <Route path="featured-institutes" element={<FeaturedInstitutes />} />
          <Route path="transactions" element={<TransactionMonitoring />} />
          <Route path="analytics" element={<ReportsAnalytics />} />
          <Route path="settings" element={<PlatformSettings />} />
          <Route path="audit-logs" element={<AuditLogs />} />
        </Route>
      </Route>

      {/* Global 404 Fallback Route */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
