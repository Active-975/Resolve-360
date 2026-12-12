import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useComplaints } from "../context/ComplaintContext";
import { fetchDashboardSummary } from "../services/dashboardService";
import "../styles/fee-learning.css";

export default function LearningDashboard() {
  const { user } = useAuth();
  const { complaints } = useComplaints();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    try {
      const data = await Promise.resolve().then(fetchDashboardSummary);
      setSummary(data);
      setError("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDashboardSummary()
      .then((data) => {
        if (!active) return;
        setSummary(data);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Something went wrong.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  function refreshSummary() {
    setLoading(true);
    setError("");
    loadSummary();
  }

  return (
    <section>
      <div className="fee-heading">
        <p className="fee-eyebrow">CONTEXT API + ASYNC STATE</p>
        <h1>Learning Dashboard</h1>
        <p>Shared data comes from Context; loading/error flags belong to this page.</p>
      </div>
      <div className="fee-panel">
        <h2>Global state example</h2>
        <p>Signed-in user: <strong>{user?.name || "Guest / not signed in"}</strong></p>
        <p>Complaints in Context: <strong>{complaints.length}</strong></p>
        <p className="fee-muted">These values can be read by any component under the providers.</p>
      </div>
      <div className="fee-panel">
        <div className="fee-panel-head">
          <h2>Async summary</h2>
          <button className="fee-button" onClick={refreshSummary} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
        {loading && <p role="status">Loading dashboard data…</p>}
        {!loading && error && <div className="fee-error" role="alert"><p>{error}</p><button className="fee-button" onClick={refreshSummary}>Try again</button></div>}
        {!loading && !error && summary && <>
          <div className="fee-stats">
            <div><span>Total</span><strong>{summary.total}</strong></div>
            <div><span>Pending</span><strong>{summary.pending}</strong></div>
            <div><span>In progress</span><strong>{summary.inProgress}</strong></div>
            <div><span>Resolved</span><strong>{summary.resolved}</strong></div>
          </div>
          <h3>Recent activity</h3>
          <ul className="fee-activity">{summary.activity.map((item) =>
            <li key={item.id}><span>{item.title}</span><span className="fee-pill">{item.status}</span></li>
          )}</ul>
        </>}
      </div>
      <div className="fee-grid two">
        <article className="fee-panel"><h2>Global state</h2><p><code>AuthContext</code> shares user data. <code>ComplaintContext</code> shares complaint data and update methods.</p></article>
        <article className="fee-panel"><h2>Local state</h2><p>Loading flags, error text, search terms, filters, and form values belong to the component using them.</p></article>
      </div>
    </section>
  );
}
