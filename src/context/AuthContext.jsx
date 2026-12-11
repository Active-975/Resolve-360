import { createContext, useContext, useState } from "react";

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
  return ["Worker", "Supervisor"].includes(value) ? "Authority" : value;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  function updateUser(nextUser) {
    const normalizedUser = nextUser
      ? { ...nextUser, role: normalizeRole(nextUser.role) }
      : null;
    setUser(normalizedUser);

    if (normalizedUser) {
      localStorage.setItem("resolve360_user", JSON.stringify(normalizedUser));
      if (normalizedUser.role) localStorage.setItem("role", normalizedUser.role);
      localStorage.setItem("isLoggedIn", "true");
    } else {
      localStorage.removeItem("resolve360_user");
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
