import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ResolveLogo from "../components/ResolveLogo";
import "../styles/login.css";

function Login() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");

    let users = [];
    let legacyUser = null;
    try {
      users = JSON.parse(localStorage.getItem("resolve360_users")) || [];
      if (!Array.isArray(users)) users = [];
      legacyUser = JSON.parse(localStorage.getItem("registeredUser") || "null");
    } catch {
      users = [];
      legacyUser = null;
    }
    if (legacyUser && !users.some((item) => item.email === legacyUser.email)) users.push(legacyUser);
    const registeredUser = users.find((item) => String(item.email || "").toLowerCase() === email.trim().toLowerCase());

    if (!registeredUser) {
      setError("No account found. Please register first.");
      return;
    }

    if (
      email.trim().toLowerCase() !== registeredUser.email.toLowerCase() ||
      password !== registeredUser.password
    ) {
      setError("Invalid email or password.");
      return;
    }

    updateUser(registeredUser);
    navigate("/role");
  };

  return (
    <div className="login-page">

      <div className="login-card">

        <ResolveLogo className="login-logo" />

        <p className="login-label">
          WELCOME BACK
        </p>

        <h1>
          Login
        </h1>

        <p className="login-subtitle">
          Login to continue to Resolve360.
        </p>

        <form onSubmit={handleLogin}>

          <div className="login-input-group">
            <label>Email</label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="login-input-group">
            <label>Password</label>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="login-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
          >
            Login →
          </button>

        </form>

        <p className="login-switch">
          Don't have an account?{" "}
          <Link to="/register">
            Register
          </Link>
        </p>

      </div>

    </div>
  );
}

export default Login;
