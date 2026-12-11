import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useComplaints } from "../../context/ComplaintContext";
import ResolveLogo from "../../components/ResolveLogo";
import "../../styles/status-update.css";

export default function StatusUpdate() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, logout: clearAuth } = useAuth();
  const { complaints, updateComplaint } = useComplaints();
  const assignedComplaints = complaints.filter((item) => user?.authorityId != null && String(item.assignedAuthorityId || "") === String(user.authorityId));

  const [selectedId, setSelectedId] = useState(id || "");
  const [status, setStatus] = useState("Pending");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (id) {
      const selected = assignedComplaints.find(
        (item) =>
          String(item.id) === String(id)
      );

      if (selected) {
        setStatus(
          selected.status === "Awaiting Confirmation" ? "Resolved" : selected.status || "Pending"
        );

        setNote(
          selected.adminNote || ""
        );
      }
    }
  }, [id, complaints, user?.authorityId]);

  function handleComplaintChange(e) {
    const value = e.target.value;

    setSelectedId(value);
    setMessage("");

    const selected = assignedComplaints.find(
      (item) =>
        String(item.id) === String(value)
    );

    if (selected) {
      setStatus(
        selected.status === "Awaiting Confirmation" ? "Resolved" : selected.status || "Pending"
      );

      setNote(
        selected.adminNote || ""
      );
    }
  }

  function updateStatus(e) {
    e.preventDefault();

    if (!selectedId) {
      setMessage(
        "Please select a complaint."
      );
      return;
    }

    const assignedComplaint = assignedComplaints.find((item) => String(item.id) === String(selectedId));
    if (user?.role !== "Authority" || !assignedComplaint) {
      setMessage("You can update only complaints assigned to your Authority ID.");
      return;
    }

    const isResolved = status === "Resolved";
    const resolutionTime = isResolved ? new Date().toISOString() : "";
    const saved = updateComplaint(selectedId, {
      status: isResolved ? "Awaiting Confirmation" : status,
      adminNote: note,
      resolvedAt: resolutionTime,
      resolvedBy: isResolved ? user?.name || user?.email || "Authority" : "",
      resolvedByEmail: isResolved ? user?.email || "" : "",
      needsConfirmation: isResolved
    });

    setMessage(saved
      ? status === "Resolved" ? "Marked resolved. The student can now confirm or reopen it." : "Complaint status updated successfully!"
      : "Could not save the update. Please try again."
    );
  }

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
            className="sidebar-link"
            onClick={() =>
              navigate(user?.role === "Admin" ? "/admin/dashboard" : "/authority/dashboard")
            }
          >
            🏠 Dashboard
          </button>

          <button
            className="sidebar-link"
            onClick={() =>
              navigate(user?.role === "Admin" ? "/admin/complaints" : "/authority/complaints")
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

        <button
          className="back-btn"
          onClick={() =>
            navigate(user?.role === "Admin" ? "/admin/complaints" : "/authority/complaints")
          }
        >
          ← Back to Complaints
        </button>

        <div className="status-page-header">

          <p className="authority-label">
            AUTHORITY PORTAL
          </p>

          <h1>
            Update Complaint Status
          </h1>

          <p>
            Update the progress of a complaint
            and add an optional note.
          </p>

        </div>

        <form
          className="status-form"
          onSubmit={updateStatus}
        >

          {/* COMPLAINT */}

          <div className="form-group">

            <label>
              Select Complaint
            </label>

            <select
              value={selectedId}
              onChange={
                handleComplaintChange
              }
            >

              <option value="">
                Select a complaint
              </option>

              {assignedComplaints.map(
                (complaint) => (

                  <option
                    key={complaint.id}
                    value={complaint.id}
                  >
                    #{complaint.id} -{" "}
                    {complaint.title ||
                      complaint.subject ||
                      "Complaint"}
                  </option>

                )
              )}

            </select>

          </div>

          {/* STATUS */}

          <div className="form-group">

            <label>
              Status
            </label>

            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value)
              }
            >

              <option value="Pending">
                Pending
              </option>

              <option value="In Progress">
                In Progress
              </option>

              <option value="Resolved">
                Resolved
              </option>

            </select>

          </div>

          {/* NOTE */}

          <div className="form-group">

            <label>
              Authority Update
            </label>

            <textarea
              value={note}
              onChange={(e) =>
                setNote(e.target.value)
              }
              placeholder="Add an update for the student and admin..."
              rows="5"
            />

          </div>

          {message && (
            <p className="status-message">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="primary-action"
          >
            Save Changes →
          </button>

        </form>

      </main>

    </div>
  );
}
