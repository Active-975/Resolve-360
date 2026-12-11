import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/done.css";

function Done() {
  const navigate = useNavigate();
  const [user, setUser] = useState({});

  useEffect(() => {
    const savedUser =
      JSON.parse(localStorage.getItem("resolve360_user")) || {};

    setUser(savedUser);
  }, []);

  return (
    <div className="done-page">
      <div className="done-card">

        <div className="done-icon">✓</div>

        <p className="done-small">RESOLVE360</p>

        <h1>Welcome, {user.name || "Student"}!</h1>

        <p className="done-message">
          Your account has been created successfully.
        </p>

        {user.hostel && (
          <p className="done-hostel">
            Hostel: <strong>{user.hostel}</strong>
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