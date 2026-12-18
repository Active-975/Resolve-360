import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "./AuthContext";

// This module exports both a provider and its matching hook by design.
/* eslint react-refresh/only-export-components: off */

const ComplaintContext = createContext(null);

function readComplaints() {
  try {
    const value = JSON.parse(localStorage.getItem("complaints"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function ComplaintProvider({ children }) {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState(readComplaints);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    if (user && !user.role) {
      return () => { active = false; };
    }

    const loadComplaints = async () => {
      try {
        const { complaints: fromServer } = await apiRequest("/complaints");
        if (!active) return;
        const current = Array.isArray(fromServer) ? fromServer : [];
        setComplaints(current);
        localStorage.setItem("complaints", JSON.stringify(current));
        setLoadError("");
      } catch (error) {
        if (!active) return;
        setComplaints([]);
        localStorage.setItem("complaints", "[]");
        setLoadError(error.message || "Could not load complaints from the server.");
        console.error("Could not load complaints from API:", error);
      }
    };

    const sync = () => { void loadComplaints(); };
    sync();
    const timer = window.setInterval(sync, 60_000);
    window.addEventListener("complaintsUpdated", sync);
    window.addEventListener("storage", sync);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("complaintsUpdated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [user]);

  function saveComplaints(next) {
    localStorage.setItem("complaints", JSON.stringify(next));
    setComplaints(next);
    return true;
  }

  async function addComplaint(complaint) {
    const previous = complaints;
    saveComplaints([...previous, complaint]);
    try {
      const { complaint: saved } = await apiRequest("/complaints", { method: "POST", body: JSON.stringify(complaint) });
      saveComplaints([...previous, saved]);
      setLoadError("");
      return true;
    } catch (error) {
      saveComplaints(previous);
      throw error;
    }
  }

  async function updateComplaint(id, changes) {
    // Wait for MySQL's API response before changing the browser copy.
    const { complaint: saved } = await apiRequest(`/complaints/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    });
    setComplaints((current) => {
      const next = current.map((item) => String(item.id) === String(id) ? saved : item);
      localStorage.setItem("complaints", JSON.stringify(next));
      return next;
    });
    setLoadError("");
    return true;
  }

  async function deleteComplaint(id) {
    await apiRequest(`/complaints/${encodeURIComponent(id)}`, { method: "DELETE" });
    setComplaints((current) => {
      const next = current.filter((item) => String(item.id) !== String(id));
      localStorage.setItem("complaints", JSON.stringify(next));
      return next;
    });
    setLoadError("");
    return true;
  }

  async function submitComplaintFeedback(id, feedback) {
    const { feedback: saved } = await apiRequest(`/complaints/${encodeURIComponent(id)}/feedback`, {
      method: "POST",
      body: JSON.stringify(feedback),
    });
    setComplaints((current) => {
      const next = current.map((item) => String(item.id) === String(id) ? { ...item, feedback: saved } : item);
      localStorage.setItem("complaints", JSON.stringify(next));
      return next;
    });
    setLoadError("");
    return saved;
  }

  return (
    <ComplaintContext.Provider value={{ complaints, loadError, addComplaint, updateComplaint, deleteComplaint, submitComplaintFeedback }}>
      {children}
    </ComplaintContext.Provider>
  );
}

export function useComplaints() {
  const value = useContext(ComplaintContext);
  if (!value) throw new Error("useComplaints must be used inside ComplaintProvider");
  return value;
}
