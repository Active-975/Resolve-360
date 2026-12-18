
import { useMemo } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import { useComplaints } from "../context/ComplaintContext.jsx";
import ResolveLogo from "../components/ResolveLogo";

import "../styles/dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { complaints } = useComplaints();

  const currentUser = user || {};

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Get complaints belonging to the logged-in student.
  const myComplaints = useMemo(() => {
    // The API returns a private, owner-scoped list so anonymous reports remain visible to their submitter.
    if (currentUser.role === "Student") return complaints;
    const email = String(currentUser.email || "")
      .trim()
      .toLowerCase();

    if (!email || !Array.isArray(complaints)) {
      return [];
    }

    return complaints.filter((complaint) => {
      const complaintEmail = String(
        complaint.email ||
          complaint.studentEmail ||
          complaint.userEmail ||
          ""
      )
        .trim()
        .toLowerCase();

      return complaintEmail === email;
    });
  }, [complaints, currentUser.email, currentUser.role]);

  // Complaint statistics: calculated from existing data.
  const totalComplaints = myComplaints.length;

  const resolvedComplaints = myComplaints.filter(
    (complaint) => {
      const status = String(complaint.status || "")
        .trim()
        .toLowerCase();

      return status === "resolved" || status === "closed" || status === "awaiting confirmation";
    }
  ).length;

  const activeComplaints =
    totalComplaints - resolvedComplaints;
  const awaitingConfirmation = myComplaints.filter(
    (complaint) => complaint.status === "Awaiting Confirmation"
  ).length;
  const resolvedRate = totalComplaints
    ? Math.round((resolvedComplaints / totalComplaints) * 100)
    : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayLabel = new Intl.DateTimeFormat("en", {
    weekday: "long", month: "long", day: "numeric"
  }).format(new Date());

  // Most recent complaints.
  const recentComplaints = [...myComplaints]
    .reverse()
    .slice(0, 3);

  // Quick issue categories.
  const quickIssues = [
    {
      icon: "💡",
      title: "Electricity",
      text: "Lights, fans or power issues",
    },
    {
      icon: "🚿",
      title: "Water",
      text: "Water supply or leakage",
    },
    {
      icon: "🧹",
      title: "Cleanliness",
      text: "Room or common area cleaning",
    },
    {
      icon: "📶",
      title: "Mess",
      text: "Food or dining service issues",
    },
  ];

  // Status badge styling.
  const getStatusClass = (status) => {
    const currentStatus = String(status || "")
      .trim()
      .toLowerCase();

    if (
      currentStatus === "resolved" ||
      currentStatus === "closed"
    ) {
      return "status-resolved";
    }

    if (currentStatus === "in progress") {
      return "status-progress";
    }

    return "status-pending";
  };

  // Priority badge styling.
  const getPriorityClass = (priority) => {
    const currentPriority = String(priority || "")
      .trim()
      .toLowerCase();

    if (currentPriority === "high") {
      return "priority-high";
    }

    if (currentPriority === "medium") {
      return "priority-medium";
    }

    return "priority-low";
  };

  // Category icon.
  const getCategoryIcon = (category) => {
    switch (
      String(category || "").trim().toLowerCase()
    ) {
      case "electricity":
        return "💡";

      case "water":
        return "🚿";


      case "cleanliness":
        return "🧹";

      default:
        return "📌";
    }
  };

  return (
    <div className="dashboard-page">
      {/* BACKGROUND GLOW */}
      <div className="glow glow-one"></div>
      <div className="glow glow-two"></div>
      <div className="glow glow-three"></div>

      {/* HEADER */}
      <header className="dashboard-header">
        <ResolveLogo
          className="dashboard-logo"
          onClick={() =>
            navigate("/student/dashboard")
          }
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" ||
              event.key === " "
            ) {
              navigate("/student/dashboard");
            }
          }}
        />

        <div className="header-right">
          <nav className="student-header-nav" aria-label="Student shortcuts">
            <NavLink to="/student/complaints">My complaints</NavLink>
            <NavLink to="/leaderboard">Campus leaderboard</NavLink>
          </nav>
          <div className="user-mini">
            <div className="user-avatar">
              {currentUser.name
                ? String(currentUser.name)
                    .charAt(0)
                    .toUpperCase()
                : "U"}
            </div>

            <div className="user-mini-info">
              <strong>
                {currentUser.name || "User"}
              </strong>

              <small>
                {currentUser.role || "Student"}
              </small>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      {/* MAIN */}
      <main className="dashboard-main">
        {/* WELCOME */}
        <section className="welcome-section">
          <div className="welcome-content">
            <p className="small-text">
              WELCOME BACK <span>✦</span>
            </p>

            <h1>
              {greeting},{" "}
              <span>
                {currentUser.name || "User"}
              </span>{" "}
              👋
            </h1>

            <p className="welcome-description">
              Manage your grievances, track resolutions,
              and make your campus experience better.
            </p>
            <p className="dashboard-date">{todayLabel} <span>·</span> Your campus, your voice.</p>

            <div className="user-tags">
              <span className="role-tag">
                ● {currentUser.role || "Student"}
              </span>

              {currentUser.hostel && (
                <span className="hostel-tag">
                  🏠 {currentUser.hostel}
                </span>
              )}
            </div>
          </div>

          <div className="welcome-orb">
            <div className="orb-ring ring-one"></div>
            <div className="orb-ring ring-two"></div>

            <div className="orb-core">
              <span>{activeComplaints}</span>
              <small>ACTIVE</small>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="stats-grid">
          <div className="stat-card stat-total">
            <div className="stat-icon purple">
              📋
            </div>

            <div>
              <p>Total Complaints</p>
              <h2>{totalComplaints}</h2>
              <div className="stat-card-track"><span style={{ width: totalComplaints ? "100%" : "8%" }} /></div>
            </div>

            <span className="stat-arrow">↗</span>
          </div>

          <div className="stat-card stat-active">
            <div className="stat-icon orange">
              ⚡
            </div>

            <div>
              <p>Active Issues</p>
              <h2>{activeComplaints}</h2>
              <div className="stat-card-track"><span style={{ width: totalComplaints ? `${Math.max(8, Math.round((activeComplaints / totalComplaints) * 100))}%` : "8%" }} /></div>
            </div>

            <span className="stat-arrow">↗</span>
          </div>

          <div className="stat-card stat-resolved">
            <div className="stat-icon green">
              ✓
            </div>

            <div>
              <p>Resolved</p>
              <h2>{resolvedComplaints}</h2>
              <div className="stat-card-track"><span style={{ width: `${resolvedRate}%` }} /></div>
            </div>

            <span className="stat-arrow">↗</span>
          </div>
        </section>

        {/* ACTION CARDS */}
        <section>
          <div className="section-heading">
            <div>
              <span>YOUR SPACE</span>
              <h2>What would you like to do?</h2>
            </div>
          </div>

          <div className="dashboard-cards">
            {/* RAISE ISSUE */}
            <div
              className="dashboard-card main-action"
              onClick={() =>
                navigate("/student/raise-issue")
              }
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  navigate("/student/raise-issue");
                }
              }}
            >
              <div className="card-top">
                <div className="card-icon purple-icon">
                  📝
                </div>

                <span className="card-number">
                  01
                </span>
              </div>

              <h2>Raise an Issue</h2>

              <p>
                Report a new complaint and let the right
                authority handle it.
              </p>

              <div className="card-link">
                Create complaint <span>→</span>
              </div>
            </div>

            {/* MY COMPLAINTS */}
            <div
              className="dashboard-card main-action"
              onClick={() =>
                navigate("/student/complaints")
              }
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  navigate("/student/complaints");
                }
              }}
            >
              <div className="card-top">
                <div className="card-icon pink-icon">
                  📋
                </div>

                <span className="card-number">
                  02
                </span>
              </div>

              <h2>My Complaints</h2>

              <p>
                Track your complaints and see their
                current resolution status.
              </p>

              <div className="card-link">
                View complaints <span>→</span>
              </div>
            </div>

            {/* QUICK RESOLUTION */}
            <div className="dashboard-card main-action">
              <div className="card-top">
                <div className="card-icon blue-icon">
                  ⚡
                </div>

                <span className="card-number">
                  03
                </span>
              </div>

              <h2>Quick Resolution</h2>

              <p>
                Choose a common issue to start a new
                complaint.
              </p>

              <div className="quick-mini-grid">
                {quickIssues.map((issue) => (
                  <button
                    key={issue.title}
                    type="button"
                    title={issue.text}
                    onClick={() =>
                      navigate(
                        `/student/raise-issue?category=${encodeURIComponent(
                          issue.title
                        )}`
                      )
                    }
                  >
                    <span>{issue.icon}</span>
                    {issue.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className={`recent-section resolution-check-card ${awaitingConfirmation ? "has-confirmation" : ""}`}>
          <div className="recent-heading">
            <div><span>YOUR RESPONSE MATTERS</span><h2>{awaitingConfirmation ? `${awaitingConfirmation} resolution${awaitingConfirmation === 1 ? "" : "s"} need your review` : "Confirm the fix or ask for more help"}</h2><p>Check completed work and reopen anything that still needs attention.</p></div>
            <button className="view-all-btn" onClick={() => navigate("/student/confirm-reopen")}>Review resolutions →</button>
          </div>
        </section>

        {/* RECENT COMPLAINTS */}
        <section className="recent-section">
          <div className="recent-heading">
            <div>
              <span>ACTIVITY</span>
              <h2>Recent Complaints</h2>
            </div>

            {myComplaints.length > 0 && (
              <button
                className="view-all-btn"
                onClick={() =>
                  navigate("/student/complaints")
                }
              >
                View all →
              </button>
            )}
          </div>

          {recentComplaints.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✨</div>

              <h3>No complaints yet</h3>

              <p>
                Everything looks clear! If something
                needs attention, you can raise an issue.
              </p>

              <button
                onClick={() =>
                  navigate("/student/raise-issue")
                }
              >
                Raise Your First Issue
              </button>
            </div>
          ) : (
            <div className="complaints-list">
              {recentComplaints.map(
                (complaint, index) => (
                  <div
                    className="complaint-row"
                    key={
                      complaint.id ||
                      complaint._id ||
                      `${complaint.title || "complaint"}-${index}`
                    }
                  >
                    <div className="complaint-icon">
                      {getCategoryIcon(
                        complaint.category
                      )}
                    </div>

                    <div className="complaint-info">
                      <h3>
                        {complaint.title ||
                          complaint.subject ||
                          complaint.category ||
                          "Complaint"}
                      </h3>

                      <p>
                        {complaint.description
                          ? `${complaint.description.slice(
                              0,
                              75
                            )}${
                              complaint.description
                                .length > 75
                                ? "..."
                                : ""
                            }`
                          : "No description available"}
                      </p>
                    </div>

                    <div className="complaint-meta">
                      <span
                        className={`status-badge ${getStatusClass(
                          complaint.status
                        )}`}
                      >
                        {complaint.status || "Pending"}
                      </span>

                      {complaint.priority && (
                        <span
                          className={`priority-badge ${getPriorityClass(
                            complaint.priority
                          )}`}
                        >
                          {complaint.priority}
                        </span>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </section>

        {/* BOTTOM CTA */}
        <section className="bottom-cta">
          <div>
            <span className="cta-small">
              RESOLVE360
            </span>

            <h2>
              Have something that needs attention?
            </h2>

            <p>
              Your voice matters. Report it and let's
              get it resolved.
            </p>
          </div>

          <button
            onClick={() =>
              navigate("/student/raise-issue")
            }
          >
            Raise an Issue <span>→</span>
          </button>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="dashboard-footer">
        <span>
          Resolve<span>360</span>
        </span>

        <p>
          Making campus better, one resolution at a time.
        </p>
      </footer>
    </div>
  );
}

export default Dashboard;
