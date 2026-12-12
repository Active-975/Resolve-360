
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useComplaints } from "../../context/ComplaintContext.jsx";
import "../../styles/status-update.css";

function StatusUpdate() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { complaints, updateComplaint } = useComplaints();

  const [chosenId, setChosenId] = useState("");
  const [statusOverride, setStatus] = useState(null);
  const [noteOverride, setAdminNote] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const selectedId = id || chosenId;

  const selectedComplaint = complaints.find((item) =>
    String(item.id) === String(selectedId)
  );
  const status = statusOverride ?? selectedComplaint?.status ?? "Pending";
  const adminNote = noteOverride ?? selectedComplaint?.adminNote ?? "";

  async function handleUpdate(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!selectedComplaint) {
      setError("Please select a valid complaint.");
      return;
    }

    try {
      await updateComplaint(selectedComplaint.id, {
        status,
        adminNote: adminNote.trim(),
      });
      setMessage("Complaint status updated successfully.");
    } catch (saveError) {
      setError(saveError.message || "Could not save the update. Please try again.");
    }
  }

  return (
    <div className="status-update-page">
      <header className="status-update-header">
        <button onClick={() => navigate("/authority/dashboard")}>
          ← Dashboard
        </button>
        <h1>Update Complaint Status</h1>
      </header>

      <main className="status-update-main">
        <p className="small-text">RESOLVE360 · AUTHORITY</p>
        <h2>Manage Complaint</h2>

        <form className="status-update-form" onSubmit={handleUpdate}>
          <div className="form-group">
            <label htmlFor="complaint">Select Complaint</label>
            <select
              id="complaint"
              value={selectedId}
              onChange={(e) => {
                setChosenId(e.target.value);
                setStatus(null);
                setAdminNote(null);
                setMessage("");
                setError("");
              }}
            >

              <option value="">Select a complaint</option>
              {complaints.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} — {item.studentName || "Student"} (
                  {item.status || "Pending"})
              
                </option>
              ))}
            </select>
          </div>

          {selectedComplaint && (
            <section className="status-complaint-details">
              <h3>{selectedComplaint.title}</h3>
              <p>
                <strong>Category:</strong>{" "}
                {selectedComplaint.category || "General"}
              </p>
              <p>
                <strong>Student:</strong>{" "}
                {selectedComplaint.studentName || "Student"}
              </p>
              <p>
                <strong>Description:</strong>{" "}
                {selectedComplaint.description}
              </p>
            </section>
          )}

          <div className="form-group">
            <label htmlFor="status">Complaint Status</label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="adminNote">Update for Student</label>
            <textarea
              id="adminNote"
              rows="5"
              placeholder="Enter an update for the student..."
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
            />
          </div>

          {error && <p className="form-error">{error}</p>}
          {message && <p className="form-success">{message}</p>}

          <button type="submit" disabled={!selectedComplaint}>
            Save Update
          </button>

          <button
            type="button"
            onClick={() => navigate("/authority/complaints")}
          >
            Back to Complaints
          </button>
        </form>
      </main>
    </div>
  );
}

export default StatusUpdate;
