import ComplaintGraph from "../ComplaintGraph";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useComplaints } from "../../context/ComplaintContext";
import ResolveLogo from "../../components/ResolveLogo";
import "../../styles/admin-dashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const { user, logout } = useAuth();
  const { complaints } = useComplaints();

  /* =========================
     STATISTICS
  ========================= */

  const totalComplaints = complaints.length;

  const pendingComplaints = complaints.filter(
    (complaint) =>
      complaint.status === "Pending" ||
      !complaint.status
  ).length;

  const inProgressComplaints = complaints.filter(
    (complaint) =>
      complaint.status === "In Progress"
  ).length;

  const resolvedComplaints = complaints.filter(
    (complaint) =>
      ["Resolved", "Awaiting Confirmation", "Closed"].includes(complaint.status)
  ).length;

  const breachedComplaints = complaints.filter((complaint) => complaint.adminAttention || complaint.slaStatus === "Breached" || (complaint.escalationLevel || 0) > 0).length;
  const adminAttentionCount = complaints.filter((complaint) => complaint.adminAttention).length;


  /* =========================
     LOGOUT
  ========================= */

  const handleLogout = () => {
    logout();
    navigate("/login");
  };


  return (
    <div className="admin-dashboard">

      {/* =========================
          HEADER
      ========================= */}

      <header className="admin-header">

        <ResolveLogo className="admin-logo" />

        <div className="admin-header-right">

          <div className="admin-user">

            <strong>
              {user.name || "Admin"}
            </strong>

            <span>
              Admin
            </span>

          </div>

          <button
            className="admin-logout"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

      </header>


      {/* =========================
          MAIN
      ========================= */}

      <main className="admin-main">

        {/* =========================
            WELCOME
        ========================= */}

        <section className="admin-welcome">

          <p>
            ADMIN PORTAL
          </p>

          <h1>
            Welcome back 👋
          </h1>

          <h2>
            {user.name || "Admin"}
          </h2>

          <span>
            Manage complaints, anonymous reports
            and SLA settings from one place.
          </span>

        </section>


        {adminAttentionCount > 0 && <button type="button" className="admin-escalation-alert" onClick={() => navigate("/admin/complaints")}><strong>{adminAttentionCount} complaint{adminAttentionCount === 1 ? " needs" : "s need"} your review</strong><span>Escalation deadline reached. Open the complaints list to review and assign an Authority.</span></button>}

        {/* =========================
            STATISTICS
        ========================= */}

        <section className="admin-stats">

          {/* TOTAL */}

          <div className="admin-stat-card">

            <div className="stat-icon">
              📋
            </div>

            <p>
              Total Complaints
            </p>

            <h2>
              {totalComplaints}
            </h2>

          </div>


          {/* PENDING */}

          <div className="admin-stat-card">

            <div className="stat-icon">
              ⏳
            </div>

            <p>
              Pending
            </p>

            <h2>
              {pendingComplaints}
            </h2>

          </div>


          {/* IN PROGRESS */}

          <div className="admin-stat-card">

            <div className="stat-icon">
              🔄
            </div>

            <p>
              In Progress
            </p>

            <h2>
              {inProgressComplaints}
            </h2>

          </div>


          {/* RESOLVED */}

          <div className="admin-stat-card">

            <div className="stat-icon">
              ✓
            </div>

            <p>
              Resolved
            </p>

            <h2>
              {resolvedComplaints}
            </h2>

          </div>


          {/* SLA */}

          <div className="admin-stat-card">

            <div className="stat-icon">
              ⚠️
            </div>

            <p>
              SLA Breached
            </p>

            <h2>
              {breachedComplaints}
            </h2>

          </div>

        </section>


        {/* =========================
            GRAPHS
        ========================= */}

        <section className="admin-section">

          <div className="section-heading">

            <div>

              <h2>
                Complaint Analytics
              </h2>

              <p>
                Overview of complaints and their current status.
              </p>

            </div>

          </div>


          <div className="admin-graphs">

            {/* CATEGORY GRAPH */}

            <div className="admin-graph-card">

              <ComplaintGraph
                complaints={complaints}
                type="category"
              />

            </div>


            {/* STATUS GRAPH */}

            <div className="admin-graph-card">

              <ComplaintGraph
                complaints={complaints}
                type="status"
              />

            </div>

          </div>


          {/* TREND GRAPH */}

          <div className="admin-graph-card admin-trend-card">

            <ComplaintGraph
              complaints={complaints}
              type="trend"
            />

          </div>

        </section>


        {/* =========================
            QUICK ACTIONS
        ========================= */}

        <section className="admin-section">

          <div className="section-heading">

            <h2>
              Quick Actions
            </h2>

            <p>
              Manage Resolve360 from here.
            </p>

          </div>


          <div className="admin-action-grid">

            {/* ALL COMPLAINTS */}

            <button
              className="admin-action-card"
              onClick={() =>
                navigate("/admin/complaints")
              }
            >

              <div className="action-icon">
                📋
              </div>

              <div>

                <h3>
                  All Complaints
                </h3>

                <p>
                  View and manage all complaints.
                </p>

              </div>

              <span>
                →
              </span>

            </button>

            <button className="admin-action-card" onClick={() => navigate("/admin/users")}>
              <div className="action-icon">👥</div>
              <div><h3>Add Authority Account</h3><p>Create an Authority login with its assignment ID.</p></div>
              <span>→</span>
            </button>

            <button className="admin-action-card" onClick={() => navigate("/admin/feedback")}>
              <div className="action-icon">★</div>
              <div><h3>Student feedback</h3><p>Review ratings and comments on resolved complaints.</p></div>
              <span>→</span>
            </button>

            <button className="admin-action-card" onClick={() => navigate("/leaderboard")}>
              <div className="action-icon">📊</div>
              <div><h3>Public Leaderboard</h3><p>View department performance and public transparency metrics.</p></div>
              <span>→</span>
            </button>


            {/* ANONYMOUS */}

            <button
              className="admin-action-card"
              onClick={() =>
                navigate(
                  "/admin/anonymous-complaints"
                )
              }
            >

              <div className="action-icon">
                🕵️
              </div>

              <div>

                <h3>
                  Anonymous Complaints
                </h3>

                <p>
                  Review complaints submitted anonymously.
                </p>

              </div>

              <span>
                →
              </span>

            </button>


            {/* SLA */}

            <button
              className="admin-action-card"
              onClick={() =>
                navigate("/admin/sla-settings")
              }
            >

              <div className="action-icon">
                ⏱️
              </div>

              <div>

                <h3>
                  SLA Settings
                </h3>

                <p>
                  Configure response and resolution times.
                </p>

              </div>

              <span>
                →
              </span>

            </button>

          </div>

        </section>


        {/* =========================
            RECENT COMPLAINTS
        ========================= */}

        <section className="admin-section">

          <div className="section-heading">

            <div>

              <h2>
                Recent Complaints
              </h2>

              <p>
                Latest complaints submitted by students.
              </p>

            </div>

            <button
              className="view-all-btn"
              onClick={() =>
                navigate("/admin/complaints")
              }
            >
              View All →
            </button>

          </div>


          {complaints.length === 0 ? (

            <div className="empty-admin">

              <div>
                📭
              </div>

              <h3>
                No complaints yet
              </h3>

              <p>
                Complaints submitted by students
                will appear here.
              </p>

            </div>

          ) : (

            <div className="recent-list">

              {complaints
                .slice(-5)
                .reverse()
                .map((complaint, index) => (

                  <div
                    className="recent-item"
                    key={
                      complaint.id ||
                      complaint.createdAt ||
                      index
                    }
                  >

                    <div>

                      <strong>
                        {complaint.category ||
                          "General Complaint"}
                      </strong>

                      <p>
                        {complaint.description ||
                          "No description"}
                      </p>

                    </div>

                    <span>
                      {complaint.status ||
                        "Pending"}
                    </span>

                  </div>

                ))}

            </div>

          )}

        </section>

      </main>

    </div>
  );
}

export default AdminDashboard;
