import { apiRequest } from "./api";

export function fetchDashboardSummary() {
  return apiRequest("/complaints").then(({ complaints }) => ({
    total: complaints.length,
    pending: complaints.filter(({ status }) => status === "Pending").length,
    inProgress: complaints.filter(({ status }) => status === "In Progress").length,
    resolved: complaints.filter(({ status }) => ["Resolved", "Closed"].includes(status)).length,
    activity: [...complaints].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3),
  }));
}
