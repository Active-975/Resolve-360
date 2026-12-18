import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useComplaints } from "../context/ComplaintContext.jsx";
import { useAuth } from "../context/AuthContext";
import ResolveLogo from "../components/ResolveLogo";
import Pagination from "../components/Pagination";
import "../styles/pagination.css";
import { useDispatch, useSelector } from "react-redux";
import {
  setStatusFilter,
  setSearchFilter,
  resetFilters,
} from "../store/store.js";
import "../styles/student-complaints.css";
import "../styles/student-feedback-actions.css";

const CLOSED_STATUSES = ["Resolved", "Awaiting Confirmation", "Closed"];

function formatDate(value) {
  if (!value) return "Date not recorded";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en", {
    month: "short", day: "numeric", year: "numeric"
  }).format(date);
}

function StudentComplaints() {
  const navigate = useNavigate();
  const { complaints, updateComplaint } = useComplaints();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const { status, search } = useSelector((state) => state.complaintFilters);
  const [page, setPage] = useState(1);
  const [updateError, setUpdateError] = useState("");
  const pageSize = 10;

  async function cancelComplaint(id) {
    setUpdateError("");
    try {
      await updateComplaint(id, { status: "Cancelled" });
    } catch (error) {
      setUpdateError(error.message || "Could not cancel the complaint. Please try again.");
    }
  }

  const email = String(user?.email || "").toLowerCase();
  const studentComplaints = user?.role === "Student" ? complaints : complaints.filter((complaint) =>
    String(complaint.email || complaint.studentEmail || complaint.userEmail || "").toLowerCase() === email
  );

  const filteredComplaints = studentComplaints
    .filter((complaint) => {
      const currentStatus = complaint.status || "Pending";
      const matchesStatus = status === "All" || currentStatus === status;
      const searchText = search.trim().toLowerCase();
      const haystack = `${complaint.title || ""} ${complaint.category || ""} ${complaint.id || ""} ${complaint.location || ""}`.toLowerCase();
      return matchesStatus && (!searchText || haystack.includes(searchText));
    })
    .slice()
    .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));

  const pageCount = Math.max(1, Math.ceil(filteredComplaints.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleComplaints = filteredComplaints.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const pendingCount = studentComplaints.filter((item) => ["Pending", "Reopened"].includes(item.status || "Pending")).length;
  const progressCount = studentComplaints.filter((item) => item.status === "In Progress").length;
  const waitingCount = studentComplaints.filter((item) => item.status === "Awaiting Confirmation").length;
  const closedCount = studentComplaints.filter((item) => ["Closed", "Resolved"].includes(item.status)).length;

  function handleLogoKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      navigate("/student/dashboard");
    }
  }

  function getStatusClass(value) {
    if (value === "In Progress") return "is-progress";
    if (value === "Awaiting Confirmation") return "is-review";
    if (CLOSED_STATUSES.includes(value)) return "is-complete";
    if (value === "Reopened") return "is-reopened";
    if (["Cancelled", "Canceled"].includes(value)) return "is-cancelled";
    return "is-pending";
  }

  function getTimelineState(complaint) {
    const current = complaint.status || "Pending";
    return {
      filed: true,
      assigned: Boolean(complaint.assignedRole) || ["In Progress", "Awaiting Confirmation", "Resolved", "Closed"].includes(current) || (complaint.escalationLevel || 0) > 0,
      work: ["Awaiting Confirmation", "Resolved", "Closed"].includes(current),
      confirmed: current === "Closed"
    };
  }

  return (
    <div className="student-complaints-page">
      <header className="student-complaints-header">
        <ResolveLogo className="student-complaints-logo" onClick={() => navigate("/student/dashboard")} onKeyDown={handleLogoKeyDown} role="button" tabIndex={0} />
        <nav className="student-complaints-nav" aria-label="Student navigation">
          <button className="subtle" onClick={() => navigate("/student/dashboard")}>Dashboard</button>
          <button className="subtle" onClick={() => navigate("/student/confirm-reopen")}>Confirm / reopen</button>
          <button className="primary" onClick={() => navigate("/student/raise-issue")}>＋ New complaint</button>
        </nav>
      </header>

      <main className="student-complaints-main">
        {updateError && <p className="form-error" role="alert">{updateError}</p>}
        <section className="complaints-hero">
          <div className="complaints-hero-copy">
            <p className="complaints-eyebrow">STUDENT PORTAL · CASE TRACKER</p>
            <h1>Your complaints,<br /><span>clearly tracked.</span></h1>
            <p>Follow every update from submission through resolution. You can confirm the fix or reopen an issue if it still needs attention.</p>
          </div>
          <div className="complaints-hero-art" aria-hidden="true">
            <div className="hero-orbit orbit-a" /><div className="hero-orbit orbit-b" />
            <div className="hero-orbit-core"><span>R</span><small>TRACKING</small></div>
            <i className="hero-spark spark-a">✦</i><i className="hero-spark spark-b">✧</i>
          </div>
        </section>

        <section className="complaint-metrics" aria-label="Complaint summary">
          <article className="metric-card metric-total"><span className="metric-icon">▤</span><div><small>ALL REPORTS</small><strong>{studentComplaints.length}</strong><span>Total complaints</span></div></article>
          <article className="metric-card metric-pending"><span className="metric-icon">◷</span><div><small>NEEDS ATTENTION</small><strong>{pendingCount}</strong><span>Pending or reopened</span></div></article>
          <article className="metric-card metric-progress"><span className="metric-icon">↻</span><div><small>IN MOTION</small><strong>{progressCount}</strong><span>Being worked on</span></div></article>
          <article className="metric-card metric-review"><span className="metric-icon">✓</span><div><small>RESOLVED / CLOSED</small><strong>{closedCount}</strong><span>{waitingCount} awaiting your confirmation</span></div></article>
        </section>

        <section className="complaint-toolbar" aria-label="Filter complaints">
          <div className="complaint-search-wrap"><span aria-hidden="true">⌕</span><input type="search" placeholder="Search title, category, location or ID" value={search} onChange={(event) => { setPage(1); dispatch(setSearchFilter(event.target.value)); }} aria-label="Search complaints" /></div>
          <select value={status} onChange={(event) => { setPage(1); dispatch(setStatusFilter(event.target.value)); }} aria-label="Filter complaints by status">
            <option value="All">All statuses</option><option value="Pending">Pending</option><option value="Reopened">Reopened</option><option value="In Progress">In progress</option><option value="Awaiting Confirmation">Awaiting confirmation</option><option value="Resolved">Resolved</option><option value="Closed">Closed</option><option value="Cancelled">Cancelled</option>
          </select>
          <button className="toolbar-reset" type="button" onClick={() => { setPage(1); dispatch(resetFilters()); }}>Reset filters</button>
        </section>

        <div className="complaint-list-heading"><div><p className="complaints-eyebrow">YOUR CASES</p><h2>Complaint activity</h2></div><span>{filteredComplaints.length} shown <b>·</b> {studentComplaints.length} total</span></div>

        {filteredComplaints.length === 0 ? (
          <section className="complaints-empty">
            <div className="empty-illustration">◎</div>
            <h2>{studentComplaints.length === 0 ? "Your tracker is ready" : "No matching complaints"}</h2>
            <p>{studentComplaints.length === 0 ? "When you report an issue, its updates and resolution timeline will appear here." : "Try another search or clear your filters."}</p>
            {studentComplaints.length === 0
              ? <button className="primary" onClick={() => navigate("/student/raise-issue")}>Submit your first complaint <span>→</span></button>
              : <button className="primary" onClick={() => { setPage(1); dispatch(resetFilters()); }}>Clear filters</button>}
          </section>
        ) : (
          <section className="student-complaints-list" aria-label="Your complaints">
            {visibleComplaints.map((complaint) => {
              const currentStatus = complaint.status || "Pending";
              const steps = getTimelineState(complaint);
              const needsReview = currentStatus === "Awaiting Confirmation";
              return (
                <article className={`student-complaint-card ${getStatusClass(currentStatus)}`} key={complaint.id}>
                  <div className="complaint-card-accent" />
                  <div className="complaint-card-header">
                    <div className="complaint-title-block">
                      <div className="complaint-tag-row"><span className="complaint-category">{complaint.category || "General"}</span><span className="complaint-id">CASE #{complaint.id}</span></div>
                      <h2>{complaint.title || "Campus issue"}</h2>
                    </div>
                    <span className={`complaint-status ${getStatusClass(currentStatus)}`}><i />{currentStatus}</span>
                  </div>

                  <p className="complaint-description">{complaint.description || "No description was provided."}</p>

                  <div className="complaint-facts">
                    <div><small>LOCATION</small><strong>{complaint.location || complaint.hostel || "Not specified"}</strong></div>
                    <div><small>SUBMITTED</small><strong>{formatDate(complaint.createdAt || complaint.date)}</strong></div>
                    <div><small>PRIORITY</small><strong className={`priority-${String(complaint.priority || "Normal").toLowerCase()}`}>{complaint.priority || "Normal"}</strong></div>
                    <div><small>ASSIGNED TO</small><strong>{["Worker", "Supervisor"].includes(complaint.assignedRole) ? "Authority" : complaint.assignedRole || "Authority"}</strong></div>
                  </div>

                  <div className="complaint-progress-block">
                    <div className="progress-caption"><strong>Resolution progress</strong><span>{currentStatus === "Closed" ? "Complete" : needsReview ? "Your confirmation needed" : currentStatus}</span></div>
                    <div className="complaint-timeline">
                      <div className={`timeline-step ${steps.filed ? "done" : ""}`}><span>1</span><small>Submitted</small></div>
                      <div className={`timeline-step ${steps.assigned ? "done" : ""}`}><span>2</span><small>Assigned</small></div>
                      <div className={`timeline-step ${steps.work ? "done" : ""}`}><span>3</span><small>Work complete</small></div>
                      <div className={`timeline-step ${steps.confirmed ? "done" : ""}`}><span>4</span><small>Confirmed</small></div>
                    </div>
                  </div>

                  {(complaint.adminNote || complaint.dueAt) && <div className="complaint-card-footer">
                    {complaint.adminNote && <div className="authority-update"><span className="update-symbol">↳</span><div><small> LATEST AUTHORITY UPDATE</small><p>{complaint.adminNote}</p></div></div>}
                    {complaint.dueAt && !CLOSED_STATUSES.includes(currentStatus) && <div className="deadline-chip"><small>RESPONSE TARGET</small><strong>{formatDate(complaint.dueAt)}</strong></div>}
                  </div>}

                  {currentStatus === "Pending" && <div className="complaint-card-actions"><button type="button" className="toolbar-reset" onClick={() => { if (window.confirm("Cancel this pending complaint?")) cancelComplaint(complaint.id); }}>Cancel complaint</button></div>}

                  {["Resolved", "Awaiting Confirmation", "Closed"].includes(currentStatus) && <div className="complaint-card-actions feedback-card-action">
                    <span>{complaint.feedback ? `You rated this ${complaint.feedback.rating} out of 5` : "The issue is resolved. How was your experience?"}</span>
                    <button type="button" className="feedback-card-button" onClick={() => navigate(`/student/complaints/${encodeURIComponent(complaint.id)}/feedback`)}>
                      {complaint.feedback ? "Edit feedback" : "Share feedback"}<span aria-hidden="true"> →</span>
                    </button>
                  </div>}

                  {needsReview && <div className="review-prompt"><p>The authority marked this issue as resolved. Did the repair solve the problem?</p><button onClick={() => navigate("/student/confirm-reopen")}>Confirm or reopen <span>→</span></button></div>}
                </article>
              );
            })}
          </section>
        )}
        <Pagination page={currentPage} pageCount={pageCount} totalItems={filteredComplaints.length} pageSize={pageSize} onPageChange={setPage} label="your complaints" />
      </main>
    </div>
  );
}

export default StudentComplaints;
