import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHomeForRole, useAuth } from "../context/AuthContext";
import ResolveLogo from "../components/ResolveLogo";
import "../styles/role.css";

function getAvailableRoles(user) {
  if (user?.role === "Authority") return ["Authority"];
  if (user?.role === "Admin") return ["Admin"];
  if (user?.role === "Student") return ["Student"];
  return ["Student", "Admin"];
}

export default function Role() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const availableRoles = getAvailableRoles(user);
  const [role, setRole] = useState(user?.role || "");
  const [hostel, setHostel] = useState(user?.hostel || "");
  const [error, setError] = useState("");

  function handleContinue() {
    if (!availableRoles.includes(role)) return setError("This account cannot use the selected role.");
    if (role === "Student" && !hostel) return setError("Please select your hostel.");
    const updatedUser = { ...user, role, hostel: role === "Student" ? hostel : "" };
    updateUser(updatedUser);
    try {
      const users = JSON.parse(localStorage.getItem("resolve360_users") || "[]");
      const userList = Array.isArray(users) ? users : [];
      const existing = userList.some((item) => item.email === updatedUser.email);
      const updatedUsers = existing
        ? userList.map((item) => item.email === updatedUser.email ? updatedUser : item)
        : [...userList, updatedUser];
      localStorage.setItem("resolve360_users", JSON.stringify(updatedUsers));
    } catch {
      // Authentication context remains available for this session.
    }
    navigate(getHomeForRole(role));
  }

  return (
    <div className="role-page">
      <div className="role-card">
        <ResolveLogo className="auth-logo" />
        <p className="auth-label">ACCOUNT TYPE</p>
        <h1>Choose your role</h1>
        <p className="auth-subtitle">{user?.role === "Authority" ? `Authority ID: ${user.authorityId || "not assigned"}` : "Your account role determines which dashboard you can access."}</p>
        <div className="role-grid">
          {availableRoles.map((item) => (
            <button key={item} type="button" className={`role-option ${role === item ? "selected" : ""}`}
              onClick={() => { setRole(item); setError(""); if (item !== "Student") setHostel(""); }}>
              {item}
            </button>
          ))}
        </div>
        {role === "Student" && <div className="hostel-section">
          <p>Select Hostel</p>
          <div className="hostel-grid">
            {["Girls Hostel", "Boys Hostel"].map((item) => (
              <button key={item} type="button" className={`role-option ${hostel === item ? "selected" : ""}`}
                onClick={() => { setHostel(item); setError(""); }}>{item}</button>
            ))}
          </div>
        </div>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="button" className="auth-submit" onClick={handleContinue}>Continue →</button>
      </div>
    </div>
  );
}
