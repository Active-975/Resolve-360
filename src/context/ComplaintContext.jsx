import { createContext, useContext, useEffect, useState } from "react";

const ComplaintContext = createContext(null);

function readComplaints() {
  try {
    const value = JSON.parse(localStorage.getItem("complaints"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readHours(complaint) {
  try {
    const settings = JSON.parse(localStorage.getItem("slaSettings")) || {};
    return Number(settings[complaint.category] || settings[complaint.priority]) || 24;
  } catch {
    return Number(complaint.slaHours) || 24;
  }
}

export function ComplaintProvider({ children }) {
  const [complaints, setComplaints] = useState(readComplaints);

  function saveComplaints(next) {
    try {
      localStorage.setItem("complaints", JSON.stringify(next));
      setComplaints(next);
      return true;
    } catch (error) {
      console.error("Could not save complaints:", error);
      return false;
    }
  }

  function addComplaint(complaint) {
    return saveComplaints([...complaints, complaint]);
  }

  function updateComplaint(id, changes) {
    const next = complaints.map((item) =>
      String(item.id) === String(id) ? { ...item, ...changes } : item
    );
    return saveComplaints(next);
  }

  function deleteComplaint(id) {
    return saveComplaints(complaints.filter((item) => String(item.id) !== String(id)));
  }

  useEffect(() => {
    const checkDeadlines = () => {
      const now = Date.now();
      const stored = readComplaints();
      let changed = false;
      const next = stored.map((item) => {
        const active = ["Pending", "In Progress", "Reopened"].includes(item.status);
        const currentRole = ["Worker", "Supervisor"].includes(item.assignedRole) ? "Authority" : item.assignedRole;
        if (!active) return item;
        const baseDate = item.createdAt || item.date;
        const fallbackDue = baseDate ? new Date(baseDate).getTime() + readHours(item) * 3600000 : NaN;
        const deadline = item.dueAt ? new Date(item.dueAt).getTime() : fallbackDue;
        if (!Number.isFinite(deadline) || deadline > now) return item;

        if (currentRole === "Admin") {
          if (item.assignedAuthorityId || item.adminAttention) return item;
          changed = true;
          return { ...item, escalationLevel: Math.max(1, item.escalationLevel || 0), escalatedAt: new Date(now).toISOString(), adminAttention: true, escalationReason: "Awaiting authority assignment" };
        }

        if (currentRole !== "Authority" || !item.assignedAuthorityId) return item;
        changed = true;
        return {
          ...item,
          assignedRole: "Admin",
          escalationLevel: Math.max(1, (item.escalationLevel || 0) + 1),
          escalatedAt: new Date(now).toISOString(),
          dueAt: null,
          adminAttention: true,
          escalationReason: "Authority response deadline exceeded"
        };
      });
      if (changed) {
        localStorage.setItem("complaints", JSON.stringify(next));
        setComplaints(next);
      }
    };
    checkDeadlines();
    const timer = window.setInterval(checkDeadlines, 60_000);
    const sync = () => setComplaints(readComplaints());
    window.addEventListener("complaintsUpdated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("complaintsUpdated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <ComplaintContext.Provider value={{ complaints, addComplaint, updateComplaint, deleteComplaint }}>
      {children}
    </ComplaintContext.Provider>
  );
}

export function useComplaints() {
  const value = useContext(ComplaintContext);
  if (!value) throw new Error("useComplaints must be used inside ComplaintProvider");
  return value;
}
