
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ResolveLogo from "../components/ResolveLogo";
import { useComplaints } from "../context/ComplaintContext";
import { apiRequest } from "../services/api";
import "../styles/raise-issue.css";

export default function RaiseIssue() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const currentUser = user || {};
  const { addComplaint } = useComplaints();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [priority, setPriority] = useState("Medium");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (
      !title.trim() ||
      !category ||
      !location.trim() ||
      !description.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    const createdAt = new Date();
    let slaSettings;
    try {
      const result = await apiRequest("/sla-settings");
      slaSettings = result.settings || {};
    } catch {
      try { slaSettings = JSON.parse(localStorage.getItem("slaSettings")) || {}; } catch { slaSettings = {}; }
    }
    const slaHours = Number(slaSettings[category] || slaSettings[priority]) || 24;
    const complaint = {
      id: Date.now().toString(),
      title: title.trim(),
      category,
      priority,
      location: location.trim(),
      description: description.trim(),
      anonymous,
      status: "Pending",
      assignedRole: "Admin",
      assignedAuthorityId: null,
      escalationLevel: 0,
      slaHours,
      dueAt: new Date(createdAt.getTime() + slaHours * 3600000).toISOString(),
      adminNote: "",
      createdAt: createdAt.toISOString(),
      department: category,
      upvotes: [],
      studentName: anonymous
        ? "Anonymous"
        : currentUser.name || currentUser.fullName || currentUser.username || "Student",
      studentEmail: anonymous ? "" : currentUser.email || "",
      studentId: anonymous ? "" : currentUser.id || currentUser._id || "",
      hostel: anonymous ? "" : currentUser.hostel || "",
    };

    try {
      await addComplaint(complaint);
    } catch (saveError) {
      setError(saveError.message || "Could not save your complaint. Please try again.");
      return;
    }

    alert("Complaint submitted successfully!");
    navigate("/student/dashboard");
  }

  return (
    <div className="raise-page">
      <header className="raise-header">
        <ResolveLogo className="raise-logo" />
        <button
          type="button"
          className="back-btn"
          onClick={() => navigate("/student/dashboard")}
        >
          ← Back to Dashboard
        </button>
      </header>

      <main className="raise-main">
        <div className="raise-heading">
          <span className="issue-badge">STUDENT PORTAL</span>
          <h1>Raise an Issue</h1>
          <p>
            Your complaint will first go to an admin for assignment to an authority.
          </p>
        </div>

        <form className="raise-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Issue Title *</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Briefly describe your issue"
              maxLength={160}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option value="">Select category</option>
                <option value="Hostel">Hostel</option>
                <option value="Mess">Mess / Food</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Electricity">Electricity</option>
                <option value="Water">Water Supply</option>
                <option value="Cleanliness">Cleanliness</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="priority">Priority *</label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Girls Hostel, Room 204"
              maxLength={255}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Issue Description *</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the issue in detail..."
              rows={6}
              maxLength={10000}
              required
            />
          </div>

          <div className="anonymous-box">
            <label className="anonymous-option">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
              />
              <span className="custom-check"></span>
              <span>
                <strong>Submit anonymously</strong>
                <small>
                  Your name and email won&apos;t be included.
                </small>
              </span>
            </label>
          </div>

          {!anonymous && (
            <div className="complainant-box">
              <div className="user-circle">
                {(currentUser.name || currentUser.fullName || currentUser.username || "S")
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div>
                <strong>
                  {currentUser.name || currentUser.fullName || currentUser.username || "Student"}
                </strong>
                <p>{currentUser.email || "Student account"}</p>
                <span className="submitted-label">
                  Submitting as logged-in student
                </span>
              </div>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="submit-issue-btn">
            Submit Complaint →
          </button>

          <p className="raise-info">
            Your complaint will be recorded with Pending status.
          </p>
        </form>
      </main>
    </div>
  );
}
