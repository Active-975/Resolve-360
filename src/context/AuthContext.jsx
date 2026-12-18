import { createContext, useContext, useEffect, useState } from "react";

// This module exports both a provider and its matching hook by design.
/* eslint react-refresh/only-export-components: off */

const AuthContext = createContext(null);

function readUser() {
  try {
    const user = JSON.parse(localStorage.getItem("resolve360_user")) || null;
    return user ? { ...user, role: normalizeRole(user.role) } : null;
  } catch {
    return null;
  }
}

function normalizeRole(role) {
  const value = String(role || "").split(/[·]/)[0].trim();
  const canonical = value.replace(/[_-]+/g, " ").toLowerCase();
  if (["worker", "supervisor", "authority"].includes(canonical)) return "Authority";
  if (canonical === "admin") return "Admin";
  if (canonical === "student") return "Student";
  return canonical ? canonical.replace(/\b\w/g, (letter) => letter.toUpperCase()) : "";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  useEffect(() => {
    const handleSessionExpired = () => setUser(null);
    window.addEventListener("resolve360:session-expired", handleSessionExpired);
    return () => window.removeEventListener("resolve360:session-expired", handleSessionExpired);
  }, []);

  function updateUser(nextUser, token) {
    const normalizedUser = nextUser
      ? { ...nextUser, role: normalizeRole(nextUser.role) }
      : null;
    setUser(normalizedUser);

    if (normalizedUser) {
      localStorage.setItem("resolve360_user", JSON.stringify(normalizedUser));
      if (token) localStorage.setItem("resolve360_token", token);
      if (normalizedUser.role) localStorage.setItem("role", normalizedUser.role);
      localStorage.setItem("isLoggedIn", "true");
    } else {
      localStorage.removeItem("resolve360_user");
      localStorage.removeItem("resolve360_token");
      localStorage.removeItem("role");
      localStorage.removeItem("isLoggedIn");
    }
  }

  function logout() {
    updateUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function getHomeForRole(role) {
  if (role === "Student") return "/student/dashboard";
  if (role === "Authority" || role === "Worker" || role === "Supervisor") return "/authority/dashboard";
  if (role === "Admin") return "/admin/dashboard";
  return "/role";
}
