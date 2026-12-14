import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { getHomeForRole, useAuth } from "../context/AuthContext";
import ResolveLogo from "../components/ResolveLogo";
import "../styles/login.css";
import { apiRequest } from "../services/api";

function Login() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { user, token } = await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      updateUser(user, token);
      // Existing accounts should return to the dashboard for their saved role.
      // Only accounts without a role need to complete role selection.
      navigate(user?.role ? getHomeForRole(user.role) : "/role");
    } catch (requestError) {
      setError(requestError.message);
    }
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
