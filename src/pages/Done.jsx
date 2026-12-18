import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ResolveLogo from "../components/ResolveLogo";
import "../styles/done.css";

function Done() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user || {};

  return (
    <div className="done-page">
      <div className="done-card">

        <ResolveLogo className="done-logo" onClick={() => navigate("/")} role="button" tabIndex={0} />

        <div className="done-icon">✓</div>

        <p className="done-small">RESOLVE360</p>

        <h1>Welcome, {currentUser.name || "Student"}!</h1>

        <p className="done-message">
          Your account has been created successfully.
        </p>

        {currentUser.hostel && (
          <p className="done-hostel">
            Hostel: <strong>{currentUser.hostel}</strong>
          </p>
        )}

        <button
          className="done-btn"
          onClick={() => navigate("/student/dashboard")}
        >
          Go to Dashboard →
        </button>

        <button
          className="done-back-btn"
          onClick={() => navigate("/login")}
        >
          Back to Login
        </button>

      </div>
    </div>
  );
}

export default Done;
