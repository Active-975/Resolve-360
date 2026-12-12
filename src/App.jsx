          import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useComplaints } from "./context/ComplaintContext";
import Intro from "./pages/Intro";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Role from "./pages/Role";
import Done from "./pages/Done";
import Dashboard from "./pages/Dashboard";
import RaiseIssue from "./pages/RaiseIssue";
import StudentComplaints from "./pages/StudentComplaints";
import AuthorityDashboard from "./pages/Authority/AuthorityDashboard";
import AuthorityComplaints from "./pages/Authority/AuthorityComplaints";
import ComplaintDetails from "./pages/Authority/ComplaintDetails";
import StatusUpdate from "./pages/Authority/StatusUpdate";
import AdminDashboard from "./pages/Authority/AdminDashboard";
import AnonymousComplaints from "./pages/Authority/AnonymousComplaints";
import SLASettings from "./pages/Authority/SLASettings";
import LearningLayout from "./components/LearningLayout";
import LearningDashboard from "./pages/LearningDashboard";
import FormExample from "./pages/FormExample";
import RequireRole from "./components/RequireRole";
import {
  AdminUsers,
  AuthorityEscalations,
  AuthorityPerformance,
  PublicLeaderboard,
  RecurringAlerts,
  StudentConfirmation
} from "./pages/PortalFeatures";

function NotFound() {
  return <main className="feature-page feature-not-found"><h1>Page not found</h1><p>This Resolve360 page does not exist.</p><a href="/">Return home</a></main>;
}

function BackendStatusBanner() {
  const { loadError } = useComplaints();
  if (!loadError) return null;
  return <div className="backend-status-banner" role="alert">
    Complaint data could not be loaded from the backend: {loadError}
  </div>;
}

export default function App() {
  return <BrowserRouter><BackendStatusBanner /><Routes>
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
      <Route path="/admin/anonymous-complaints" element={<AnonymousComplaints />} />
      <Route path="/admin/sla-settings" element={<SLASettings />} />
      <Route path="/authority/anonymous-complaints" element={<Navigate to="/admin/anonymous-complaints" replace />} />
      <Route path="/authority/sla-settings" element={<Navigate to="/admin/sla-settings" replace />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes></BrowserRouter>;
}
