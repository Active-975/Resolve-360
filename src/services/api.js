const API_BASE = import.meta.env.VITE_API_URL || "/api";

export async function apiRequest(path, options = {}) {
  let response;
  let token;
  try {
    token = localStorage.getItem("resolve360_token");
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Cannot connect to the server. Start it with npm run server.");
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    if (response.status === 401 && token) {
      localStorage.removeItem("resolve360_user");
      localStorage.removeItem("resolve360_token");
      localStorage.removeItem("role");
      localStorage.removeItem("isLoggedIn");
      window.dispatchEvent(new Event("resolve360:session-expired"));
    }
    throw new Error(payload.message || "The request could not be completed.");
  }
  return response.status === 204 ? null : response.json();
}
