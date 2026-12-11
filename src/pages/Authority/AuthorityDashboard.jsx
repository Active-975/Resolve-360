import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useComplaints } from "../../context/ComplaintContext";
import ResolveLogo from "../../components/ResolveLogo";
import "../../styles/authority-dashboard.css";

export default function AuthorityDashboard() {
  const navigate = useNavigate();

  const { user, logout: clearAuth } = useAuth();
  const { complaints } = useComplaints();

  const authorityComplaints = complaints.filter((item) => user?.authorityId != null && String(item.assignedAuthorityId || "") === String(user.authorityId));
  const total = authorityComplaints.length;

  const pending = authorityComplaints.filter(
    (item) => item.status === "Pending"
  ).length;

  const inProgress = authorityComplaints.filter(
    (item) => item.status === "In Progress"
  ).length;

  const resolved = authorityComplaints.filter(
    (item) => ["Resolved", "Awaiting Confirmation", "Closed"].includes(item.status)
  ).length;

  function logout() {
    clearAuth();
    navigate("/login");
  }

  return (
    <div className="authority-layout">

      {/* SIDEBAR */}

      <aside className="authority-sidebar">

        <ResolveLogo className="authority-logo" />

        <nav>

          <button
            className="sidebar-link active"
            onClick={() =>
              navigate("/authority/dashboard")
            }
          >
            🏠 Dashboard
          </button>

          <button
            className="sidebar-link"
            onClick={() =>
              navigate("/authority/complaints")
            }
          >
            📋 Complaints
          </button>

        </nav>

        <button
          className="logout-btn"
          onClick={logout}
        >
          Logout
        </button>

      </aside>

      {/* MAIN */}

      <main className="authority-main">

        <div className="authority-header">

          <div>
            <p className="authority-label">
              AUTHORITY PORTAL
            </p>

            <h1>
              Welcome back 👋
            </h1>

            <p>
              Manage and resolve complaints efficiently.
            </p>
          </div>

          <div className="authority-user">

            <div className="user-avatar">
              {user.name
                ? user.name.charAt(0).toUpperCase()
                : "A"}
            </div>

            <div>
              <strong>
                {user.name || "Authority"}
              </strong>

              <span>
                {user.role || "Admin"}
              </span>
            </div>

          </div>

        </div>

        {/* STATS */}

        <div className="stats-grid">

          <div className="stat-card">
            <span>📋</span>
            <p>Total Complaints</p>
            <h2>{total}</h2>
          </div>

          <div className="stat-card">
            <span>⏳</span>
            <p>Pending</p>
            <h2>{pending}</h2>
          </div>

          <div className="stat-card">
            <span>🔄</span>
            <p>In Progress</p>
            <h2>{inProgress}</h2>
          </div>

          <div className="stat-card">
            <span>✓</span>
            <p>Resolved</p>
            <h2>{resolved}</h2>
          </div>

        </div>

        {/* QUICK ACTIONS */}

        <section className="authority-section">

          <h2>
            Quick Actions
          </h2>

          <div className="quick-actions">

            <button
              onClick={() =>
                navigate("/authority/complaints")
              }
            >
              <span>📋</span>
              <div>
                <strong>View Complaints</strong>
                <small>
                  View complaints assigned to your Authority ID
                </small>
              </div>
            </button>

            <button
              onClick={() =>
                navigate("/authority/status-update")
              }
            >
              <span>🔄</span>
              <div>
                <strong>Update Status</strong>
                <small>
                  Update complaint progress
                </small>
              </div>
            </button>

            <button onClick={() => navigate("/authority/escalated")}>
              <span>⚠️</span><div><strong>Escalated cases</strong><small>Review overdue or reopened complaints</small></div>
            </button>
            <button onClick={() => navigate("/authority/performance")}>
              <span>📈</span><div><strong>Performance score</strong><small>See resolution and escalation metrics</small></div>
            </button>
            <button onClick={() => navigate("/authority/recurring")}>
              <span>🔁</span><div><strong>Recurring alerts</strong><small>Find repeated location issues</small></div>
            </button>

          </div>

        </section>

        {/* RECENT COMPLAINTS */}

        <section className="authority-section">

          <div className="section-heading">

            <h2>
              Recent Complaints
            </h2>

            <button
              onClick={() =>
                navigate("/authority/complaints")
              }
            >
              View All →
            </button>

          </div>

          {authorityComplaints.length === 0 ? (

            <div className="empty-state">
              <div>📭</div>
              <h3>No complaints yet</h3>
              <p>
                Complaints assigned to your Authority ID
                will appear here.
              </p>
            </div>

          ) : (

            <div className="recent-list">

              {authorityComplaints
                .slice(0, 5)
                .map((complaint) => (

                  <div
                    className="recent-item"
                    key={complaint.id}
                    onClick={() =>
                      navigate(
                        `/authority/complaint-details/${complaint.id}`
                      )
                    }
                  >

                    <div>

                      <strong>
                        {complaint.title ||
                          complaint.subject ||
                          "Complaint"}
                      </strong>

                      <p>
                        {complaint.category ||
                          "General"}
                      </p>

                    </div>

                    <span
                      className={`status ${String(
                        complaint.status || "Pending"
                      )
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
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
