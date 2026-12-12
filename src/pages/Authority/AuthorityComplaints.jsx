import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useComplaints } from "../../context/ComplaintContext";
import { apiRequest } from "../../services/api";
import ResolveLogo from "../../components/ResolveLogo";
import Pagination from "../../components/Pagination";
import "../../styles/pagination.css";
import "../../styles/authority-complaints.css";

export default function AuthorityComplaints() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [authorityIdByComplaint, setAuthorityIdByComplaint] = useState({});
  const [assignmentMessages, setAssignmentMessages] = useState({});
  const [authorityAccounts, setAuthorityAccounts] = useState([]);
  const pageSize = 10;
  const { user, logout: clearAuth } = useAuth();
  const { complaints, updateComplaint } = useComplaints();

  useEffect(() => {
    if (user?.role !== "Admin") return;
    apiRequest("/authorities")
      .then(({ authorities }) => setAuthorityAccounts(authorities || []))
      .catch((error) => console.error("Could not load Authority accounts:", error));
  }, [user?.role]);

  function logout() {
    clearAuth();
    navigate("/login");
  }

  const assignedComplaints = complaints.filter((complaint) => {
    if (user?.role === "Admin") return true;
    return user?.role === "Authority" && user?.authorityId != null && String(complaint.assignedAuthorityId || "") === String(user.authorityId);
  });

  const filteredComplaints = assignedComplaints.filter(
    (complaint) => {

      const text =
        `${complaint.title || ""} ${
          complaint.subject || ""
        } ${complaint.category || ""} ${
          complaint.description || ""
        }`.toLowerCase();

      const matchesSearch =
        text.includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" ||
        complaint.status === filter;

      return (
        matchesSearch &&
        matchesFilter
      );
    }
  );

  const needsAdminReview = assignedComplaints.filter((item) => item.adminAttention).length;
  const pageCount = Math.max(1, Math.ceil(filteredComplaints.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleComplaints = filteredComplaints.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  async function assignToAuthority(complaint) {
    const id = String(authorityIdByComplaint[complaint.id] || "").trim();
    const authority = authorityAccounts.find((item) => String(item.authorityId || "").trim().toLowerCase() === id.toLowerCase());
    if (!authority) {
      setAssignmentMessages((current) => ({ ...current, [complaint.id]: "Enter the unique ID of a registered Authority account." }));
      return;
    }
    const assignedAt = new Date();
    const hours = Number(complaint.slaHours) || 24;
    setAssignmentMessages((current) => ({ ...current, [complaint.id]: "Saving assignment..." }));
    try {
      await updateComplaint(complaint.id, {
        assignedRole: "Authority", assignedAuthorityId: authority.authorityId, assignedAuthorityName: authority.name || authority.username || authority.email,
        assignedAuthorityEmail: authority.email || "", assignedAt: assignedAt.toISOString(),
        dueAt: new Date(assignedAt.getTime() + hours * 3600000).toISOString(), adminAttention: false
      });
      setAssignmentMessages((current) => ({ ...current, [complaint.id]: `Assigned to ${authority.name || authority.email} (ID: ${authority.authorityId}).` }));
    } catch (error) {
      setAssignmentMessages((current) => ({ ...current, [complaint.id]: error.message || "Could not save assignment." }));
    }
  }

  return (
    <div className="authority-layout">

      <aside className="authority-sidebar">

        <ResolveLogo className="authority-logo" />

        <nav>

          <button
            className="sidebar-link"
            onClick={() =>
              navigate(user?.role === "Admin" ? "/admin/dashboard" : "/authority/dashboard")
            }
          >
            🏠 Dashboard
          </button>

          <button
            className="sidebar-link active"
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

      <main className="authority-main">

        <div className="page-heading">

          <div>
            <p className="authority-label">
              {user?.role === "Admin" ? "ADMIN PORTAL" : "AUTHORITY PORTAL"}
            </p>

            <h1>
              {user?.role === "Admin" ? "Complaints Overview" : "Assigned Complaints"}
            </h1>

            <p>
              {user?.role === "Admin" ? "Assign each complaint to a registered Authority using that account’s unique ID. Only the assigned Authority can update its status." : `Only complaints assigned to your Authority ID (${user?.authorityId || "ID unavailable"}) appear here.`}
            </p>
          </div>

        </div>

        {user?.role === "Admin" && needsAdminReview > 0 && <div className="admin-escalation-alert" role="status">{needsAdminReview} complaint{needsAdminReview === 1 ? " needs" : "s need"} admin review after reaching its escalation deadline.</div>}

        {/* SEARCH + FILTER */}

        <div className="complaint-controls">

          <input
            type="text"
            placeholder="Search complaints..."
            value={search}
            onChange={(e) =>
              { setPage(1); setSearch(e.target.value); }
            }
          />

          <select
            value={filter}
            onChange={(e) =>
              { setPage(1); setFilter(e.target.value); }
            }
          >
            <option value="All">
              All
            </option>

            <option value="Pending">
              Pending
            </option>

            <option value="In Progress">
              In Progress
            </option>

            <option value="Resolved">
              Resolved
            </option>
            <option value="Reopened">Reopened</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Awaiting Confirmation">Awaiting Confirmation</option>
            <option value="Closed">Closed</option>

          </select>

        </div>

        {/* COMPLAINT LIST */}

        <div className="complaints-container">

          {filteredComplaints.length === 0 ? (

            <div className="empty-state">

              <div>📭</div>

              <h3>
                No complaints found
              </h3>

              <p>
                Try changing your search
                or filter.
              </p>

            </div>

          ) : (

            visibleComplaints.map(
              (complaint) => (

                <div
                  className="complaint-card"
                  key={complaint.id}
                  onClick={() =>
                    navigate(
                      `/authority/complaint-details/${complaint.id}`
                    )
                  }
                >

                  <div className="complaint-top">

                    <div>

                      <h3>
                        {complaint.title ||
                          complaint.subject ||
                          "Complaint"}
                      </h3>

                      <p>
                        ID: #
                        {complaint.id}
                      </p>

                    </div>

                    <span
                      className={`status ${String(
                        complaint.status ||
                          "Pending"
                      )
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {complaint.status ||
                        "Pending"}
                    </span>

                  </div>

                  <p className="complaint-description">

                    {complaint.description ||
                      "No description available."}

                  </p>

                  <div className="complaint-meta">

                    <span>
                      📁{" "}
                      {complaint.category ||
                        "General"}
                    </span>

                    <span>
                      👤{" "}
                      {complaint.anonymous ? "Anonymous" : complaint.studentName ||
                        complaint.name ||
                        "Student"}
                    </span>

                    <span>
                      📅{" "}
                      {complaint.date || "Recently"}
                    </span>
                  </div>

                  {user?.role === "Admin" && <div className="admin-assignment" onClick={(event) => event.stopPropagation()}>
                    <div><strong>Authority assignment</strong><small>{complaint.assignedAuthorityId ? `Currently assigned: ${complaint.assignedAuthorityName || "Authority"} · ID ${complaint.assignedAuthorityId}` : "Not assigned to an Authority yet."}</small></div>
                    <label>Authority unique ID
                      <input list={`authority-ids-${complaint.id}`} value={authorityIdByComplaint[complaint.id] || ""} onChange={(event) => setAuthorityIdByComplaint((current) => ({ ...current, [complaint.id]: event.target.value }))} placeholder="Enter the Authority ID issued by Admin" />
                      <datalist id={`authority-ids-${complaint.id}`}>{authorityAccounts.map((account) => <option key={account.authorityId} value={account.authorityId}>{account.name || account.email}</option>)}</datalist>
                    </label>
                    <button type="button" onClick={() => assignToAuthority(complaint)}>Assign complaint</button>
                    {assignmentMessages[complaint.id] && <small role="status">{assignmentMessages[complaint.id]}</small>}
                    {complaint.adminAttention && <strong className="escalation-badge">Escalated · admin review required</strong>}
                  </div>}

                </div>

              )
            )

          )}

        </div>
        <Pagination page={currentPage} pageCount={pageCount} totalItems={filteredComplaints.length} pageSize={pageSize} onPageChange={setPage} label={user?.role === "Admin" ? "all complaints" : "assigned complaints"} />

      </main>

    </div>
  );
}
