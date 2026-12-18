import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ResolveLogo from "../components/ResolveLogo";
import { useComplaints } from "../context/ComplaintContext";
import { apiRequest } from "../services/api";
import "../styles/student-feedback.css";

const ratingLabels = ["Poor", "Fair", "Good", "Very good", "Excellent"];

export default function StudentFeedback() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { submitComplaintFeedback } = useComplaints();
  const [complaint, setComplaint] = useState(null);
  const [eligible, setEligible] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`/complaints/${encodeURIComponent(id)}/feedback`)
      .then(({ complaint: current, feedback, eligible: canReview }) => {
        if (!active) return;
        setComplaint(current);
        setEligible(canReview);
        if (feedback) {
          setRating(feedback.rating);
          setComment(feedback.comment || "");
        }
      })
      .catch((cause) => { if (active) setError(cause.message || "Could not load this complaint."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!rating) {
      setError("Choose a star rating before saving your feedback.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await submitComplaintFeedback(id, { rating, comment });
      setNotice("Your feedback has been saved. Thank you for helping improve campus services.");
    } catch (cause) {
      setError(cause.message || "Could not save your feedback. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="student-feedback-page">
      <header className="student-feedback-header">
        <ResolveLogo className="student-feedback-logo" onClick={() => navigate("/student/dashboard")} role="button" tabIndex={0} />
        <nav aria-label="Student navigation">
          <Link to="/student/dashboard">Dashboard</Link>
          <Link to="/student/complaints">My complaints</Link>
          <Link className="feedback-nav-current" to={`/student/complaints/${encodeURIComponent(id)}/feedback`}>Feedback</Link>
        </nav>
      </header>

      <main className="student-feedback-main">
        <Link className="feedback-back-link" to="/student/complaints">← Back to my complaints</Link>
        <section className="feedback-card">
          <div className="feedback-heading-mark" aria-hidden="true">✳</div>
          <p className="feedback-eyebrow">CLOSE THE LOOP</p>
          <h1>How did we do?</h1>
          {loading ? <p className="feedback-intro">Loading your complaint…</p> : complaint ? <>
            <p className="feedback-intro">Your feedback helps the campus team understand what worked and where service can improve.</p>
            <div className="feedback-case">
              <span>{complaint.category} · Case #{complaint.id}</span>
              <strong>{complaint.title}</strong>
              <span className="feedback-case-status">{complaint.status}</span>
            </div>
            {!eligible && <div className="feedback-not-ready" role="status"><strong>Feedback opens after resolution.</strong><span>This complaint is still being handled. You can leave feedback once its status is resolved.</span></div>}
            {eligible && <form onSubmit={handleSubmit}>
              <fieldset className="feedback-rating" disabled={saving}>
                <legend>Rate your resolution</legend>
                <div className="feedback-stars" role="group" aria-label="Choose a rating from one to five stars">
                  {ratingLabels.map((label, index) => {
                    const value = index + 1;
                    return <button key={value} type="button" className={value <= rating ? "is-selected" : ""}
                      aria-label={`${value} out of 5 stars: ${label}`} aria-pressed={rating === value}
                      onClick={() => { setRating(value); setError(""); }}>
                      <span aria-hidden="true">★</span>
                    </button>;
                  })}
                </div>
                <span className="feedback-rating-label" aria-live="polite">{rating ? ratingLabels[rating - 1] : "Select a rating"}</span>
              </fieldset>
              <label className="feedback-comment-label" htmlFor="complaint-feedback">What could we do better? <span>Optional</span></label>
              <textarea id="complaint-feedback" value={comment} maxLength={2000}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share a note about your experience…" rows={5} />
              <div className="feedback-form-footer"><span>{comment.length}/2000</span><button type="submit" disabled={saving || !rating}>{saving ? "Saving…" : "Save feedback"}<span aria-hidden="true"> →</span></button></div>
            </form>}
          </> : <p className="feedback-intro">We couldn’t find that complaint in your account.</p>}
          {error && <p className="feedback-message is-error" role="alert">{error}</p>}
          {notice && <p className="feedback-message is-success" role="status">{notice}</p>}
          <p className="feedback-privacy">Feedback is available to the Admin review team. Your identity stays hidden for anonymous complaints.</p>
        </section>
      </main>
    </div>
  );
}
