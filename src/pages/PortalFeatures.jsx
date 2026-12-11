import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useComplaints } from "../context/ComplaintContext";
import ResolveLogo from "../components/ResolveLogo";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import "../styles/portal-features.css";

function PortalHeader({ title, publicPage = false }) {
  const { user } = useAuth();
  const role = user?.role;
  const links = publicPage
    ? [["Home", "/"], ["Login", "/login"]]
    : role === "Student"
      ? [["Dashboard", "/student/dashboard"], ["Submit complaint", "/student/raise-issue"], ["Track complaints", "/student/complaints"], ["Confirm / reopen", "/student/confirm-reopen"], ["Leaderboard", "/leaderboard"]]
      : role === "Admin"
        ? [["Overview", "/admin/dashboard"], ["Add Authority", "/admin/users"], ["Anonymous", "/admin/anonymous-complaints"], ["Categories / SLA", "/admin/sla-settings"], ["Leaderboard", "/leaderboard"]]
        : [["Dashboard", "/authority/dashboard"], ["Assigned", "/authority/complaints"], ["Escalated", "/authority/escalated"], ["Performance", "/authority/performance"], ["Recurring alerts", "/authority/recurring"]];
  return <header className="feature-header">
    <Link className="feature-brand" to="/"><ResolveLogo /></Link>
    <div className="feature-heading"><small>{publicPage ? "PUBLIC TRANSPARENCY" : `${role || "PORTAL"} WORKSPACE`}</small><h1>{title}</h1></div>
    <nav aria-label="Portal navigation">{links.map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}</nav>
  </header>;
}

function FeatureShell({ title, children, publicPage = false }) {
  return <div className="feature-page"><PortalHeader title={title} publicPage={publicPage} /><main className="feature-main">{children}</main></div>;
}

function complaintOwnerEmail(item) {
  return String(item.studentEmail || item.email || "").toLowerCase();
}

export function StudentConfirmation() {
  const { user } = useAuth();
  const { complaints, updateComplaint } = useComplaints();
  const [message, setMessage] = useState("");
  const mine = complaints.filter((item) => complaintOwnerEmail(item) === String(user?.email || "").toLowerCase()
    && ["Awaiting Confirmation", "Resolved", "Closed", "Reopened"].includes(item.status));

  function confirm(item) {
    updateComplaint(item.id, { status: "Closed", confirmedAt: new Date().toISOString(), needsConfirmation: false });
    setMessage(`Complaint ${item.id} confirmed and closed.`);
  }

  function reopen(item) {
    const dueAt = new Date(Date.now() + 24 * 3600000).toISOString();
    updateComplaint(item.id, {
      status: "Reopened", assignedRole: item.assignedAuthorityId ? "Authority" : "Admin", escalationLevel: Math.max(1, item.escalationLevel || 0),
      reopenedAt: new Date().toISOString(), dueAt, needsConfirmation: false,
      adminNote: "Student requested that the issue be reopened."
    });
    setMessage(`Complaint ${item.id} reopened and routed for authority assignment.`);
  }

  return <FeatureShell title="Confirm or reopen a resolution">
    <p className="feature-intro">When the authority team marks work resolved, confirm that it is fixed or reopen it for review.</p>
    {message && <p className="feature-success" role="status">{message}</p>}
    {!mine.length ? <div className="feature-empty">No complaints are waiting for your confirmation.</div> : mine.map((item) => <article className="feature-card" key={item.id}>
      <div><small>#{item.id} · {item.category || "General"}</small><h2>{item.title || item.category || "Complaint"}</h2><p>{item.status} · {item.location || "Location not listed"}</p></div>
      <div className="feature-actions">
        {item.status === "Awaiting Confirmation" && <button onClick={() => confirm(item)}>Confirm fixed</button>}
        {item.status !== "Reopened" && <button className="secondary" onClick={() => reopen(item)}>Reopen issue</button>}
      </div>
    </article>)}
  </FeatureShell>;
}

export function AuthorityEscalations() {
  const { user } = useAuth();
  const { complaints } = useComplaints();
  const navigate = useNavigate();
  const escalated = complaints.filter((item) => (item.escalationLevel || 0) > 0 && item.assignedRole === "Authority"
    && user?.role === "Authority" && String(item.assignedAuthorityId || "") === String(user?.authorityId || ""));
  return <FeatureShell title="Escalated complaints">
    <p className="feature-intro">Overdue issues are escalated from the authority team to admin. Reopened issues return to the authority team.</p>
    {!escalated.length ? <div className="feature-empty">No complaints are currently escalated to your role.</div> : escalated.map((item) => <article className="feature-card" key={item.id}>
      <div><small>Level {item.escalationLevel} · assigned to {item.assignedRole === "Worker" || item.assignedRole === "Supervisor" ? "Authority" : item.assignedRole || "Authority"}</small><h2>{item.title || item.category}</h2><p>{item.category} · {item.location} · {item.status}</p><p className="feature-muted">{item.adminNote || "Escalated after the response deadline."}</p></div>
      <button onClick={() => navigate(`/authority/status-update/${item.id}`)}>Resolve / update</button>
    </article>)}
  </FeatureShell>;
}

export function AuthorityPerformance() {
  const { user } = useAuth();
  const { complaints } = useComplaints();
  const identity = String(user?.email || user?.name || "").toLowerCase();
  const handled = complaints.filter((item) => String(item.resolvedByEmail || item.resolvedBy || "").toLowerCase() === identity);
  const onTime = handled.filter((item) => item.resolvedAt && (!item.dueAt || new Date(item.resolvedAt) <= new Date(item.dueAt))).length;
  const escalated = complaints.filter((item) => String(item.assignedAuthorityId || "") === String(user?.authorityId || "") && (item.escalationLevel || 0) > 0).length;
  const score = Math.max(0, Math.min(100, 80 + onTime * 5 - escalated * 10));
  return <FeatureShell title="Performance score">
    <p className="feature-intro">Your score reflects recorded on-time resolutions and escalations in this browser prototype.</p>
    <div className="feature-score"><span>{score}</span><small>TEAM SCORE / 100</small></div>
    <div className="feature-stats"><article><strong>{handled.length}</strong><span>Resolved by you</span></article><article><strong>{onTime}</strong><span>On time</span></article><article><strong>{escalated}</strong><span>Escalated cases</span></article></div>
    <p className="feature-muted">A starting score of 80 is used until your account has activity.</p>
  </FeatureShell>;
}

export function RecurringAlerts() {
  const { user } = useAuth();
  const { complaints } = useComplaints();
  const authorityComplaints = useMemo(() => complaints.filter((item) => user?.authorityId != null && String(item.assignedAuthorityId || "") === String(user.authorityId)), [complaints, user?.authorityId]);
  const alerts = useMemo(() => {
    const since = Date.now() - 60 * 24 * 3600000;
    const groups = new Map();
    authorityComplaints.forEach((item) => {
      if (item.createdAt && new Date(item.createdAt).getTime() < since) return;
      const key = `${String(item.category || "General").toLowerCase()}|${String(item.location || "Unknown").toLowerCase()}`;
      const group = groups.get(key) || { category: item.category || "General", location: item.location || "Location not listed", items: [] };
      group.items.push(item);
      groups.set(key, group);
    });
    return [...groups.values()].filter((group) => group.items.length >= 3).sort((a, b) => b.items.length - a.items.length);
  }, [authorityComplaints]);
  return <FeatureShell title="Recurring issue alerts">
    <p className="feature-intro">Patterns among your assigned complaints with at least three reports at the same location and category in the last 60 days are flagged for a permanent fix.</p>
    {!alerts.length ? <div className="feature-empty">No recurring issue pattern has reached the alert threshold.</div> : alerts.map((group) => <article className="feature-card" key={`${group.category}-${group.location}`}>
      <div><small>REPEATED ISSUE · {group.items.length} REPORTS</small><h2>{group.category} at {group.location}</h2><p>Review this location for a permanent repair.</p></div>
      <Link to="/authority/complaints">Review cases</Link>
    </article>)}
  </FeatureShell>;
}

export function AdminUsers() {
  const [form, setForm] = useState({ authorityId: "", name: "", email: "", password: "" });
  const [message, setMessage] = useState("");

  function createAuthority(event) {
    event.preventDefault();
    setMessage("");

    const authorityId = form.authorityId.trim();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;
    if (!authorityId || !name || !email || !password) return setMessage("Complete all four fields.");

    let users = [];
    try {
      const stored = JSON.parse(localStorage.getItem("resolve360_users")) || [];
      users = Array.isArray(stored) ? stored : [];
      const legacy = JSON.parse(localStorage.getItem("registeredUser") || "null");
      if (legacy && !users.some((item) => String(item.email || "").toLowerCase() === String(legacy.email || "").toLowerCase())) users.push(legacy);
    } catch { users = []; }

    if (users.some((item) => String(item.email || "").toLowerCase() === email)) {
      return setMessage("An account already uses this email address.");
    }
    if (users.some((item) => String(item.authorityId || "").trim().toLowerCase() === authorityId.toLowerCase())) {
      return setMessage("This Authority ID is already in use. Enter a unique ID.");
    }

    const account = {
      id: crypto.randomUUID(),
      authorityId,
      name,
      email,
      username: email.split("@")[0],
      password,
      role: "Authority"
    };

    try {
      localStorage.setItem("resolve360_users", JSON.stringify([...users, account]));
      setMessage(`Authority account created. Assignment ID: ${authorityId}. The Authority can sign in with ${email}.`);
      setForm({ authorityId: "", name: "", email: "", password: "" });
    } catch {
      setMessage("Could not save the Authority account in this browser.");
    }
  }

  return <FeatureShell title="Add Authority account">
    <p className="feature-intro">Create an Authority login. The unique Authority ID you enter is used when assigning complaints.</p>
    <form className="feature-form authority-account-form" onSubmit={createAuthority}>
      <h2>Authority account details</h2>
      <label className="authority-field">Authority ID (unique)<input required value={form.authorityId} onChange={(event) => setForm({ ...form, authorityId: event.target.value })} placeholder="e.g. AUTH-1001" /></label>
      <label className="authority-field">Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Authority name" /></label>
      <label className="authority-field">Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="authority@example.com" /></label>
      <label className="authority-field">Password<input required type="password" minLength="8" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /></label>
      <button type="submit">Create Authority account</button>
      {message && <p className="feature-success" role="status">{message}</p>}
    </form>
  </FeatureShell>;
}

const SLA_CATEGORIES = ["Electricity", "Water", "Cleanliness", "Hostel", "Mess", "Infrastructure", "Other"];

function readSlaSettings() {
  const defaults = { Electricity: 24, Water: 48, Cleanliness: 24, Hostel: 24, Mess: 12, Infrastructure: 48, Other: 48 };
  try { return { ...defaults, ...(JSON.parse(localStorage.getItem("slaSettings")) || {}) }; } catch { return defaults; }
}

export function CategorySLASettings() {
  const { complaints } = useComplaints();
  const [settings, setSettings] = useState(readSlaSettings);
  const [saved, setSaved] = useState(false);
  function save() {
    localStorage.setItem("slaSettings", JSON.stringify(settings));
    const now = Date.now();
    const updated = complaints.map((item) => {
      if (!["Pending", "In Progress", "Reopened"].includes(item.status)) return item;
      const hours = Number(settings[item.category]) || Number(item.slaHours) || 24;
      return { ...item, slaHours: hours, dueAt: new Date((item.createdAt ? new Date(item.createdAt).getTime() : now) + hours * 3600000).toISOString() };
    });
    localStorage.setItem("complaints", JSON.stringify(updated));
    window.dispatchEvent(new Event("complaintsUpdated"));
    setSaved(true);
  }
  return <FeatureShell title="Category and SLA settings">
    <p className="feature-intro">Set the response deadline for each complaint category. Active complaints use the updated category window.</p>
    <div className="feature-sla-list">{SLA_CATEGORIES.map((category) => <label key={category}><span>{category}</span><div><input type="number" min="1" max="720" value={settings[category] || 24} onChange={(e) => { setSettings({ ...settings, [category]: e.target.value }); setSaved(false); }} /><span>hours</span></div></label>)}</div>
    <button onClick={save}>Save category SLAs</button>{saved && <p className="feature-success" role="status">SLA settings saved.</p>}
  </FeatureShell>;
}

export function PublicLeaderboard() {
  const { complaints } = useComplaints();
  const data = useMemo(() => {
    const resolvedStatuses = ["Resolved", "Awaiting Confirmation", "Closed"];
    const resolved = complaints.filter((item) => resolvedStatuses.includes(item.status));
    const departments = new Map();
    complaints.forEach((item) => {
      const department = item.department || item.category || "General";
      const row = departments.get(department) || { department, received: 0, resolved: 0, pending: 0, inProgress: 0, totalHours: 0, durationCount: 0, onTime: 0, slaTracked: 0 };
      row.received += 1;
      if (resolvedStatuses.includes(item.status)) {
        row.resolved += 1;
        const start = new Date(item.createdAt || item.date).getTime();
        const end = new Date(item.resolvedAt || item.confirmedAt || item.updatedAt).getTime();
        if (Number.isFinite(start) && Number.isFinite(end) && end >= start) { row.totalHours += (end - start) / 3600000; row.durationCount += 1; }
        const due = new Date(item.dueAt).getTime();
        if (Number.isFinite(due) && Number.isFinite(end)) { row.slaTracked += 1; if (end <= due) row.onTime += 1; }
      } else if (["Pending", "Reopened"].includes(item.status) || !item.status) row.pending += 1;
      else if (item.status === "In Progress") row.inProgress += 1;
      departments.set(department, row);
    });
    const rows = [...departments.values()].map((row) => ({ ...row, average: row.durationCount ? row.totalHours / row.durationCount : null, success: row.received ? row.resolved / row.received * 100 : 0, sla: row.slaTracked ? row.onTime / row.slaTracked * 100 : null })).sort((a, b) => b.success - a.success || (a.average ?? Infinity) - (b.average ?? Infinity));
    const tracked = resolved.filter((item) => Number.isFinite(new Date(item.dueAt).getTime()) && Number.isFinite(new Date(item.resolvedAt || item.confirmedAt || item.updatedAt).getTime()));
    const months = Array.from({ length: 6 }, (_, index) => { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index)); return { key: `${date.getFullYear()}-${date.getMonth()}`, month: date.toLocaleDateString("en", { month: "short" }), received: 0, resolved: 0 }; });
    const monthIndex = new Map(months.map((month, index) => [month.key, index]));
    complaints.forEach((item) => { const date = new Date(item.createdAt || item.date); const idx = monthIndex.get(`${date.getFullYear()}-${date.getMonth()}`); if (idx !== undefined) { months[idx].received += 1; if (resolvedStatuses.includes(item.status)) months[idx].resolved += 1; } });
    return { rows, resolved, tracked, months };
  }, [complaints]);
  const total = complaints.length;
  const slaRate = data.tracked.length ? Math.round(data.tracked.filter((item) => new Date(item.resolvedAt || item.confirmedAt || item.updatedAt) <= new Date(item.dueAt)).length / data.tracked.length * 100) : null;
  const fastest = [...data.rows].filter((row) => row.average != null).sort((a, b) => a.average - b.average)[0];
  const highestSla = [...data.rows].filter((row) => row.sla != null).sort((a, b) => b.sla - a.sla)[0];
  return <FeatureShell title="Department leaderboard" publicPage>
    <section className="leaderboard-hero"><div><span className="leaderboard-kicker">PUBLIC VIEW · AGGREGATED RESULTS</span><h2>Accountability, at a glance.</h2><p>See how departments are resolving community issues. Individual reports and identities stay private.</p></div><span className="leaderboard-mark">360°</span></section>
    <section className="leaderboard-stats" aria-label="Complaint statistics">
      {[[total, "Total complaints", "◷"], [data.resolved.length, "Resolved", "✓"], [complaints.filter((x) => ["Pending", "Reopened"].includes(x.status) || !x.status).length, "Pending", "○"], [complaints.filter((x) => x.status === "In Progress").length, "In progress", "↻"], [complaints.filter((x) => (x.escalationLevel || 0) > 0 || x.status === "Escalated").length, "Escalated", "↑"], [slaRate == null ? "—" : `${slaRate}%`, "SLA compliance", "↗"]].map(([value, label, icon]) => <article className="leaderboard-stat" key={label}><span>{icon}</span><strong>{value}</strong><small>{label}</small></article>)}
    </section>
    <section className="leaderboard-section"><div className="leaderboard-section-head"><div><small>DEPARTMENT SCORECARD</small><h2>Performance rankings</h2></div><span>Ranked by resolution rate</span></div>
      {!data.rows.length ? <div className="feature-empty">Department performance will appear when complaints are submitted.</div> : <div className="feature-table-wrap"><table className="feature-table leaderboard-table"><thead><tr><th>Rank</th><th>Department</th><th>Received</th><th>Resolved</th><th>Pending</th><th>Success rate</th><th>Avg. time</th><th>SLA</th></tr></thead><tbody>{data.rows.map((row, index) => <tr key={row.department}><td><span className={`rank-badge ${index < 3 ? "top" : ""}`}>{String(index + 1).padStart(2, "0")}</span></td><td><strong>{row.department}</strong></td><td>{row.received}</td><td>{row.resolved}</td><td>{row.pending}</td><td><span className="rate-value">{Math.round(row.success)}%</span><span className="rate-track"><i style={{ width: `${row.success}%` }} /></span></td><td>{row.average == null ? "—" : `${row.average < 1 ? Math.round(row.average * 60) + " min" : row.average.toFixed(1) + " hrs"}`}</td><td>{row.sla == null ? "—" : `${Math.round(row.sla)}%`}</td></tr>)}</tbody></table></div>}
      <p className="leaderboard-note">SLA figures use resolved complaints with recorded deadlines. Resolution time uses recorded timestamps; missing data is shown as —.</p>
    </section>
    <section className="leaderboard-lower">
      <article className="leaderboard-panel"><div className="leaderboard-section-head"><div><small>SIX MONTH VIEW</small><h2>Complaint trends</h2></div></div><div className="leaderboard-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.months} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}><CartesianGrid stroke="#302642" vertical={false} /><XAxis dataKey="month" tick={{ fill: "#a99bb8", fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "#a99bb8", fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: "#171121", border: "1px solid #49375d", borderRadius: 10, color: "#fff" }} /><Bar dataKey="received" name="Received" fill="#604b78" radius={[5, 5, 0, 0]} /><Bar dataKey="resolved" name="Resolved" fill="#c45bea" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div><div className="leaderboard-legend"><span><i className="received-dot" /> Received</span><span><i /> Resolved</span></div></article>
      <article className="leaderboard-panel"><div className="leaderboard-section-head"><div><small>PUBLIC RECOGNITION</small><h2>Department highlights</h2></div></div><div className="leaderboard-awards">{[["✦", "Fastest resolution", fastest?.department, fastest ? `${fastest.average.toFixed(1)} hours average` : "Awaiting resolution data"], ["◎", "Highest SLA compliance", highestSla?.department, highestSla ? `${Math.round(highestSla.sla)}% within deadline` : "Awaiting SLA records"], ["↗", "Most improved", null, "Monthly comparison will appear as data builds"]].map(([icon, label, name, detail]) => <div className="leaderboard-award" key={label}><span className="award-icon">{icon}</span><div><small>{label}</small><strong>{name || "—"}</strong><p>{detail}</p></div></div>)}</div></article>
    </section>
    <p className="leaderboard-privacy">🔒 This public dashboard contains department-level totals only. Private complaint details, reporter identities, and individual staff scores are never displayed.</p>
  </FeatureShell>;
}
