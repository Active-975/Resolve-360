import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useComplaints } from "./context/ComplaintContext";
import { useAuth } from "./context/AuthContext";
import RequireRole from "./components/RequireRole";

const Intro = lazy(() => import("./pages/Intro"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Role = lazy(() => import("./pages/Role"));
const Done = lazy(() => import("./pages/Done"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const RaiseIssue = lazy(() => import("./pages/RaiseIssue"));
const StudentComplaints = lazy(() => import("./pages/StudentComplaints"));
const StudentFeedback = lazy(() => import("./pages/StudentFeedback"));
const AuthorityDashboard = lazy(() => import("./pages/Authority/AuthorityDashboard"));
const AuthorityComplaints = lazy(() => import("./pages/Authority/AuthorityComplaints"));
const ComplaintDetails = lazy(() => import("./pages/Authority/ComplaintDetails"));
const StatusUpdate = lazy(() => import("./pages/Authority/StatusUpdate"));
const AdminDashboard = lazy(() => import("./pages/Authority/AdminDashboard"));
const AnonymousComplaints = lazy(() => import("./pages/Authority/AnonymousComplaints"));
const SLASettings = lazy(() => import("./pages/Authority/SLASettings"));
const LearningLayout = lazy(() => import("./components/LearningLayout"));
const LearningDashboard = lazy(() => import("./pages/LearningDashboard"));
const FormExample = lazy(() => import("./pages/FormExample"));
const lazyPortalFeature = (name) => lazy(() => import("./pages/PortalFeatures").then((module) => ({ default: module[name] })));
const AdminFeedback = lazyPortalFeature("AdminFeedback");
const AdminUsers = lazyPortalFeature("AdminUsers");
const AuthorityEscalations = lazyPortalFeature("AuthorityEscalations");
const AuthorityPerformance = lazyPortalFeature("AuthorityPerformance");
const PublicLeaderboard = lazyPortalFeature("PublicLeaderboard");
const RecurringAlerts = lazyPortalFeature("RecurringAlerts");
const StudentConfirmation = lazyPortalFeature("StudentConfirmation");

function NotFound() {
  return <main className="feature-page feature-not-found"><h1>Page not found</h1><p>This Resolve360 page does not exist.</p><a href="/">Return home</a></main>;
}

function BackendStatusBanner() {
  const { loadError } = useComplaints();
  const { user } = useAuth();
  if (!user?.role || !loadError) return null;
  return <div className="backend-status-banner" role="alert">
    Complaint data could not be loaded from the backend: {loadError}
  </div>;
}

function RouteLoading() {
  return <main className="route-loading" role="status" aria-live="polite">Loading Resolve360…</main>;
}

export default function App() {
  return <BrowserRouter><BackendStatusBanner /><Suspense fallback={<RouteLoading />}><Routes>
    <Route element={<LearningLayout />}>
      <Route path="/learning" element={<LearningDashboard />} />
      <Route path="/learning/forms" element={<FormExample />} />
    </Route>

    <Route path="/" element={<Intro />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/done" element={<Done />} />
    <Route path="/leaderboard" element={<PublicLeaderboard />} />

    <Route element={<RequireRole />}>
      <Route path="/role" element={<Role />} />
    </Route>

    <Route element={<RequireRole roles={["Student"]} />}>
      <Route path="/student/dashboard" element={<Dashboard />} />
      <Route path="/dashboard" element={<Navigate to="/student/dashboard" replace />} />
      <Route path="/student/raise-issue" element={<RaiseIssue />} />
      <Route path="/student/complaints" element={<StudentComplaints />} />
      <Route path="/student/complaints/:id/feedback" element={<StudentFeedback />} />
      <Route path="/student/confirm-reopen" element={<StudentConfirmation />} />
    </Route>

    <Route element={<RequireRole roles={["Authority"]} />}>
      <Route path="/authority/dashboard" element={<AuthorityDashboard />} />
      <Route path="/authority/complaints" element={<AuthorityComplaints />} />
      <Route path="/authority/escalated" element={<AuthorityEscalations />} />
      <Route path="/authority/performance" element={<AuthorityPerformance />} />
      <Route path="/authority/recurring" element={<RecurringAlerts />} />
    </Route>

    <Route element={<RequireRole roles={["Authority", "Admin"]} />}>
      <Route path="/authority/complaint-details" element={<ComplaintDetails />} />
      <Route path="/authority/complaint-details/:id" element={<ComplaintDetails />} />
    </Route>

    <Route element={<RequireRole roles={["Authority"]} />}>
      <Route path="/authority/status-update" element={<StatusUpdate />} />
      <Route path="/authority/status-update/:id" element={<StatusUpdate />} />
    </Route>

    <Route element={<RequireRole roles={["Admin"]} />}>
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/complaints" element={<AuthorityComplaints />} />
      <Route path="/admin/users" element={<AdminUsers />} />
      <Route path="/admin/feedback" element={<AdminFeedback />} />
      <Route path="/admin/anonymous-complaints" element={<AnonymousComplaints />} />
      <Route path="/admin/sla-settings" element={<SLASettings />} />
      <Route path="/authority/anonymous-complaints" element={<Navigate to="/admin/anonymous-complaints" replace />} />
      <Route path="/authority/sla-settings" element={<Navigate to="/admin/sla-settings" replace />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes></Suspense></BrowserRouter>;
}
