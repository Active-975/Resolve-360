import express from "express";
import crypto from "node:crypto";
import { Buffer } from "node:buffer";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

const app = express();
const port = Number(process.env.API_PORT || process.env.PORT) || 4000;
const staticDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const isProduction = process.env.NODE_ENV === "production";
const complaintCategories = ["Hostel", "Mess", "Infrastructure", "Electricity", "Water", "Cleanliness", "Other"];
const complaintPriorities = ["Low", "Medium", "High", "Urgent"];
const mysqlHost = process.env.MYSQL_HOST || "127.0.0.1";
const sessionSecret = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production"
  ? ""
  : "resolve360-local-development-secret-change-before-deploying");
if (!sessionSecret) throw new Error("Set SESSION_SECRET before running in production.");
const pool = mysql.createPool({
  host: mysqlHost,
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "resolve360",
  // MySQL 8's caching_sha2_password needs TLS or public-key retrieval.
  // Enable retrieval only for a loopback development server by default.
  allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "::1"].includes(mysqlHost)
    && process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== "false",
  waitForConnections: true,
  connectionLimit: 10,
});

async function escalateOverdueComplaints() {
  await pool.execute(`
    UPDATE complaints
    SET admin_attention = TRUE,
        escalation_level = GREATEST(escalation_level, 1),
        escalated_at = COALESCE(escalated_at, CURRENT_TIMESTAMP),
        escalation_reason = 'Awaiting authority assignment'
    WHERE status IN ('Pending', 'In Progress', 'Reopened')
      AND assigned_role = 'Admin'
      AND assigned_authority_user_id IS NULL
      AND admin_attention = FALSE
      AND COALESCE(due_at, DATE_ADD(created_at, INTERVAL sla_hours HOUR)) <= CURRENT_TIMESTAMP
  `);

  await pool.execute(`
    UPDATE complaints
    SET assigned_role = 'Admin',
        escalation_level = escalation_level + 1,
        escalated_at = CURRENT_TIMESTAMP,
        due_at = NULL,
        admin_attention = TRUE,
        escalation_reason = 'Authority response deadline exceeded'
    WHERE status IN ('Pending', 'In Progress', 'Reopened')
      AND assigned_role = 'Authority'
      AND assigned_authority_user_id IS NOT NULL
      AND admin_attention = FALSE
      AND COALESCE(due_at, DATE_ADD(created_at, INTERVAL sla_hours HOUR)) <= CURRENT_TIMESTAMP
  `);
}

app.use(express.json({ limit: "1mb" }));

function sendError(res, status, message) {
  return res.status(status).json({ message });
}

function displayValue(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function issueToken(userId) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 })).toString("base64url");
  const signature = crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

async function loadOptionalUser(req, res, next) {
  try {
    const authorization = req.get("authorization") || "";
    if (!authorization.startsWith("Bearer ")) return next();
    const tokenParts = authorization.slice(7).split(".");
    if (tokenParts.length !== 2 || tokenParts.some((part) => !/^[\w-]+$/.test(part))) {
      return sendError(res, 401, "Your session is invalid. Please log in again.");
    }
    const [payload, signature] = tokenParts;
    const expected = crypto.createHmac("sha256", sessionSecret).update(payload).digest();
    const actual = Buffer.from(signature, "base64url");
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return sendError(res, 401, "Your session is invalid. Please log in again.");
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!claims || typeof claims !== "object" || Array.isArray(claims)) {
      return sendError(res, 401, "Your session is invalid. Please log in again.");
    }
    if (!Number.isSafeInteger(claims.sub) || claims.sub < 1 || !Number.isFinite(claims.exp)) {
      return sendError(res, 401, "Your session is invalid. Please log in again.");
    }
    if (claims.exp <= Date.now() / 1000) return sendError(res, 401, "Your session has expired. Please log in again.");
    const [rows] = await pool.execute("SELECT * FROM users WHERE user_id = ?", [claims.sub]);
    if (!rows.length) return sendError(res, 401, "The account for this session no longer exists.");
    req.dbUser = rows[0];
    req.user = publicUser(rows[0]);
    next();
  } catch (cause) {
    next(cause);
  }
}

function requireAuth(req, res, next) {
  loadOptionalUser(req, res, (cause) => {
    if (cause) return next(cause);
    if (!req.dbUser) return sendError(res, 401, "Please log in to continue.");
    next();
  });
}

function requireRole(...roles) {
  return (req, res, next) => requireAuth(req, res, (cause) => {
    if (cause) return next(cause);
    if (!roles.includes(displayValue(req.dbUser.role))) return sendError(res, 403, "You do not have permission to do that.");
    next();
  });
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split("$");
  if (parts.length === 3 && parts[0] === "scrypt") {
    const candidate = crypto.scryptSync(password, parts[1], 64);
    return crypto.timingSafeEqual(candidate, Buffer.from(parts[2], "hex"));
  }
  if (/^\$2[aby]\$/.test(storedHash || "")) return bcrypt.compareSync(password, storedHash);
  // Compatibility with accounts created by older versions that used SHA-256.
  if (/^[a-f\d]{64}$/i.test(storedHash || "")) {
    const candidate = crypto.createHash("sha256").update(password).digest();
    return crypto.timingSafeEqual(candidate, Buffer.from(storedHash, "hex"));
  }
  return false;
}

function publicUser(row) {
  return {
    id: row.user_id,
    name: row.name,
    email: row.email,
    username: row.username || row.email.split("@")[0],
    gender: row.gender || "",
    role: displayValue(row.role),
    hostel: row.hostel || "",
    authorityId: row.authority_code || "",
    createdAt: row.created_at,
  };
}

function asIso(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function complaintFromRow(row) {
  const anonymous = Boolean(row.anonymous);
  let upvotes = row.upvotes || [];
  if (typeof upvotes === "string") {
    try { upvotes = JSON.parse(upvotes); } catch { upvotes = []; }
  }
  return {
    id: row.complaint_id,
    studentId: row.student_id || "",
    studentName: anonymous ? "Anonymous" : row.student_name || "Student",
    studentEmail: anonymous ? "" : row.student_email || "",
    email: anonymous ? "" : row.student_email || "",
    hostel: anonymous ? "" : row.student_hostel || "",
    title: row.title || row.subcategory || row.category,
    category: displayValue(row.category),
    subcategory: displayValue(row.subcategory),
    priority: displayValue(row.priority),
    location: row.location || "",
    description: row.description,
    anonymous,
    status: displayValue(row.status),
    assignedRole: displayValue(row.assigned_role),
    assignedAuthorityId: row.authority_code || null,
    assignedAuthorityUserId: row.assigned_authority_user_id || null,
    assignedAuthorityName: row.authority_name || "",
    assignedAuthorityEmail: row.authority_email || "",
    assignedAt: asIso(row.assigned_at),
    assignedDepartment: row.assigned_department,
    department: row.assigned_department || row.category,
    escalationLevel: row.escalation_level,
    slaHours: row.sla_hours,
    dueAt: asIso(row.due_at),
    adminNote: row.admin_note || "",
    adminAttention: Boolean(row.admin_attention),
    escalatedAt: asIso(row.escalated_at),
    escalationReason: row.escalation_reason || "",
    needsConfirmation: Boolean(row.needs_confirmation),
    resolvedAt: asIso(row.resolved_at),
    confirmedAt: asIso(row.confirmed_at),
    reopenedAt: asIso(row.reopened_at),
    cancelledAt: asIso(row.cancelled_at),
    resolvedByEmail: row.resolved_by_email || "",
    resolvedBy: row.resolved_by_email || "",
    upvotes: Array.isArray(upvotes) ? upvotes : [],
    createdAt: asIso(row.created_at),
    date: asIso(row.created_at),
    updatedAt: asIso(row.updated_at),
  };
}

const complaintSelect = `SELECT c.*, s.name AS student_name, s.email AS student_email,
  s.hostel AS student_hostel, a.authority_code, a.name AS authority_name,
  a.email AS authority_email
  FROM complaints c
  LEFT JOIN users s ON s.user_id = c.student_id
  LEFT JOIN users a ON a.user_id = c.assigned_authority_user_id`;

async function getComplaint(id) {
  const [rows] = await pool.execute(`${complaintSelect} WHERE c.complaint_id = ?`, [id]);
  return rows.length ? complaintFromRow(rows[0]) : null;
}

async function isComplaintOwnedByUser(complaintId, userId) {
  const [rows] = await pool.execute(
    "SELECT complaint_id FROM complaints WHERE complaint_id = ? AND (owner_user_id = ? OR student_id = ?) LIMIT 1",
    [complaintId, userId, userId],
  );
  return rows.length > 0;
}

async function recordComplaintEvent({ complaintId, actorUserId = null, eventType, oldStatus = null, newStatus = null, note = null }) {
  await pool.execute(
    `INSERT INTO complaint_events
      (complaint_id, actor_user_id, event_type, old_status, new_status, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [complaintId, actorUserId, eventType, oldStatus, newStatus, note],
  );
}

function dateOrNull(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function saveComplaint(complaint, id = null) {
  const studentId = complaint.anonymous ? null : (Number(complaint.studentId) || null);
  let authorityUserId = null;
  if (complaint.assignedAuthorityId) {
    const [authorities] = await pool.execute(
      "SELECT user_id FROM users WHERE authority_code = ? AND role = 'Authority' LIMIT 1",
      [String(complaint.assignedAuthorityId)],
    );
    if (!authorities.length) throw Object.assign(new Error("The assigned Authority account was not found."), { status: 400 });
    authorityUserId = authorities[0].user_id;
  }

  const values = [
    studentId, authorityUserId, complaint.title || "", complaint.category || "Other",
    complaint.subcategory || "", complaint.priority || "Medium", complaint.location || null,
    complaint.description || "", Boolean(complaint.anonymous), complaint.status || "Pending",
    complaint.assignedRole || "Admin", complaint.assignedDepartment || complaint.department || null,
    Number(complaint.escalationLevel) || 0, Number(complaint.slaHours) || 24,
    dateOrNull(complaint.dueAt), complaint.adminNote || null, Boolean(complaint.adminAttention),
    dateOrNull(complaint.escalatedAt), complaint.escalationReason || null,
    Boolean(complaint.needsConfirmation), dateOrNull(complaint.resolvedAt),
    dateOrNull(complaint.confirmedAt), dateOrNull(complaint.reopenedAt),
    dateOrNull(complaint.cancelledAt), complaint.resolvedByEmail || complaint.resolvedBy || null,
    JSON.stringify(Array.isArray(complaint.upvotes) ? complaint.upvotes : []),
    dateOrNull(complaint.createdAt) || new Date(), dateOrNull(complaint.assignedAt),
  ];
  const columns = `student_id, assigned_authority_user_id, title, category, subcategory,
    priority, location, description, anonymous, status, assigned_role, assigned_department,
    escalation_level, sla_hours, due_at, admin_note, admin_attention, escalated_at,
    escalation_reason, needs_confirmation, resolved_at, confirmed_at, reopened_at,
    cancelled_at, resolved_by_email, upvotes, created_at, assigned_at`;

  if (id == null) {
    const ownerUserId = Number(complaint.ownerUserId || complaint.studentId) || null;
    const [result] = await pool.execute(
      `INSERT INTO complaints (${columns}, owner_user_id) VALUES (${values.map(() => "?").join(", ")}, ?)`,
      [...values, ownerUserId],
    );
    return result.insertId;
  }

  const assignments = columns.split(",").map((column) => `${column.trim()} = ?`).join(", ");
  await pool.execute(`UPDATE complaints SET ${assignments} WHERE complaint_id = ?`, [...values, id]);
  return id;
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "mysql" });
  } catch {
    sendError(res, 503, "MySQL is unavailable. Check the server and MYSQL settings in server/.env.");
  }
});

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const { name, email, username, password, gender } = req.body || {};
    if (![name, email, username, password, gender].every((value) => typeof value === "string" && value.trim())) {
      return sendError(res, 400, "Please provide all required account details.");
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (name.trim().length > 150 || username.trim().length > 80 || normalizedEmail.length > 254) {
      return sendError(res, 400, "Name, username, or email is too long.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return sendError(res, 400, "Enter a valid email address.");
    }
    if (password.length < 8 || password.length > 128) {
      return sendError(res, 400, "Password must be between 8 and 128 characters.");
    }
    if (!["Female", "Male", "Other"].includes(gender)) {
      return sendError(res, 400, "Choose a valid gender option.");
    }
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, username, gender, role, hostel, password_hash)
       VALUES (?, ?, ?, ?, '', '', ?)`,
      [name.trim(), normalizedEmail, username.trim(), gender, hashPassword(password)],
    );
    const [rows] = await pool.execute("SELECT * FROM users WHERE user_id = ?", [result.insertId]);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (cause) {
    if (cause.code === "ER_DUP_ENTRY") return sendError(res, 409, "An account already exists for this email.");
    next(cause);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const [rows] = await pool.execute("SELECT * FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
    const row = rows[0];
    if (!row || typeof password !== "string" || !verifyPassword(password, row.password_hash)) {
      return sendError(res, 401, "Invalid email or password. Older accounts may need a password reset.");
    }
    res.json({ user: publicUser(row), token: issueToken(row.user_id) });
  } catch (cause) {
    next(cause);
  }
});

app.post("/api/authorities", requireRole("Admin"), async (req, res, next) => {
  try {
    const { authorityId, name, email, password } = req.body || {};
    if (![authorityId, name, email, password].every((value) => typeof value === "string" && value.trim())) {
      return sendError(res, 400, "Authority ID, name, email, and password are required.");
    }
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, username, gender, role, hostel, authority_code, password_hash)
       VALUES (?, ?, ?, '', 'Authority', '', ?, ?)`,
      [name.trim(), email.trim().toLowerCase(), email.trim().split("@")[0], authorityId.trim(), hashPassword(password)],
    );
    const [rows] = await pool.execute("SELECT * FROM users WHERE user_id = ?", [result.insertId]);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (cause) {
    if (cause.code === "ER_DUP_ENTRY") return sendError(res, 409, "This email or Authority ID is already in use.");
    next(cause);
  }
});

app.get("/api/authorities", requireRole("Admin"), async (_req, res, next) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM users WHERE role = 'Authority' ORDER BY name");
    res.json({ authorities: rows.map(publicUser) });
  } catch (cause) {
    next(cause);
  }
});

app.get("/api/feedback", requireRole("Admin"), async (req, res, next) => {
  try {
    const rating = req.query.rating == null || req.query.rating === "All" ? null : Number(req.query.rating);
    const search = String(req.query.search || "").trim().slice(0, 120);
    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(req.query.pageSize) || 25)));
    if (rating != null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      return sendError(res, 400, "Rating filter must be between 1 and 5.");
    }
    const conditions = [];
    const values = [];
    if (rating != null) { conditions.push("f.rating = ?"); values.push(rating); }
    if (search) {
      conditions.push("(c.title LIKE ? OR c.category LIKE ? OR f.comment LIKE ?)");
      const pattern = `%${search}%`;
      values.push(pattern, pattern, pattern);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [[summary]] = await pool.query(
      `SELECT COUNT(*) AS total, COALESCE(ROUND(AVG(rating), 1), 0) AS average,
              COALESCE(SUM(rating <= 2), 0) AS low_ratings
       FROM complaint_feedback`,
    );
    const [[count]] = await pool.execute(
      `SELECT COUNT(*) AS total FROM complaint_feedback f JOIN complaints c ON c.complaint_id = f.complaint_id ${where}`,
      values,
    );
    const [rows] = await pool.execute(
      `SELECT f.feedback_id, f.complaint_id, c.title, c.category, c.status,
              c.anonymous, f.rating, f.comment, f.created_at, f.updated_at,
              CASE WHEN c.anonymous THEN 'Anonymous student' ELSE COALESCE(u.name, 'Former student') END AS student_name
       FROM complaint_feedback f
       JOIN complaints c ON c.complaint_id = f.complaint_id
       LEFT JOIN users u ON u.user_id = f.student_id
       ${where}
       ORDER BY f.updated_at DESC, f.feedback_id DESC
       LIMIT ? OFFSET ?`,
      [...values, pageSize, (page - 1) * pageSize],
    );
    res.json({
      summary: { total: Number(summary.total), average: Number(summary.average), lowRatings: Number(summary.low_ratings) },
      feedback: rows.map((row) => ({
        id: Number(row.feedback_id), complaintId: row.complaint_id,
        title: row.title, category: displayValue(row.category), status: displayValue(row.status),
        anonymous: Boolean(row.anonymous), studentName: row.student_name,
        rating: Number(row.rating), comment: row.comment,
        createdAt: asIso(row.created_at), updatedAt: asIso(row.updated_at),
      })),
      pagination: { page, pageSize, total: Number(count.total), pageCount: Math.max(1, Math.ceil(Number(count.total) / pageSize)) },
    });
  } catch (cause) {
    next(cause);
  }
});

app.patch("/api/users/:id", requireAuth, async (req, res, next) => {
  try {
    if (Number(req.params.id) !== req.dbUser.user_id && displayValue(req.dbUser.role) !== "Admin") {
      return sendError(res, 403, "You can update only your own account.");
    }
    const allowed = ["name", "username", "gender", "role", "hostel"];
    const changes = Object.fromEntries(allowed.filter((field) => field in (req.body || {})).map((field) => [field, req.body[field]]));
    if (!Object.keys(changes).length) return sendError(res, 400, "No supported user fields were provided.");
    if ("role" in changes) {
      const [currentRows] = await pool.execute("SELECT role FROM users WHERE user_id = ?", [req.params.id]);
      if (!currentRows.length) return sendError(res, 404, "User not found.");
      const currentRole = displayValue(currentRows[0].role);
      const nextRole = displayValue(changes.role);
      if (currentRole && currentRole !== nextRole) return sendError(res, 403, "An account role cannot be changed through role selection.");
      if (!currentRole && !["Student", "Admin"].includes(nextRole)) return sendError(res, 400, "Choose Student or Admin.");
      changes.role = nextRole;
    }
    const fields = Object.keys(changes);
    await pool.execute(`UPDATE users SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")} WHERE user_id = ?`, [...Object.values(changes), req.params.id]);
    const [rows] = await pool.execute("SELECT * FROM users WHERE user_id = ?", [req.params.id]);
    if (!rows.length) return sendError(res, 404, "User not found.");
    res.json({ user: publicUser(rows[0]) });
  } catch (cause) {
    next(cause);
  }
});

app.get("/api/complaints", loadOptionalUser, async (req, res, next) => {
  try {
    let query = `${complaintSelect}`;
    let values = [];
    if (req.dbUser) {
      const role = displayValue(req.dbUser.role);
      if (role === "Student") {
        query += " WHERE c.owner_user_id = ? OR c.student_id = ?";
        values = [req.dbUser.user_id, req.dbUser.user_id];
      } else if (role === "Authority") {
        query += " WHERE c.assigned_authority_user_id = ? AND c.assigned_role = 'Authority'";
        values = [req.dbUser.user_id];
      } else if (role !== "Admin") {
        return sendError(res, 403, "This account cannot view complaints.");
      }
    }
    query += " ORDER BY c.created_at DESC";
    const [rows] = await pool.execute(query, values);
    const complaints = rows.map(complaintFromRow);
    if (req.dbUser) {
      if (displayValue(req.dbUser.role) === "Student") {
        const [feedbackRows] = await pool.execute(
          `SELECT f.complaint_id, f.rating, f.comment, f.created_at, f.updated_at
           FROM complaint_feedback f
           JOIN complaints c ON c.complaint_id = f.complaint_id
          WHERE (c.owner_user_id = ? OR c.student_id = ?) AND f.student_id = ?`,
          [req.dbUser.user_id, req.dbUser.user_id, req.dbUser.user_id],
        );
        const feedbackByComplaint = new Map(feedbackRows.map((row) => [Number(row.complaint_id), {
          rating: Number(row.rating), comment: row.comment,
          createdAt: asIso(row.created_at), updatedAt: asIso(row.updated_at),
        }]));
        for (const complaint of complaints) complaint.feedback = feedbackByComplaint.get(Number(complaint.id)) || null;
      }
      return res.json({ complaints });
    }
    const publicComplaints = complaints.map(({ id, category, department, status, createdAt, resolvedAt, confirmedAt, updatedAt, dueAt }) => ({
      id, category, department, status, createdAt, resolvedAt, confirmedAt, updatedAt, dueAt,
    }));
    res.json({ complaints: publicComplaints });
  } catch (cause) {
    next(cause);
  }
});

app.post("/api/complaints", requireAuth, async (req, res, next) => {
  try {
    const { title, category, priority, location, description, anonymous, subcategory } = req.body || {};
    if (typeof title !== "string" || !title.trim() || title.trim().length > 160
      || typeof description !== "string" || !description.trim() || description.trim().length > 10000) {
      return sendError(res, 400, "Provide a complaint title (up to 160 characters) and description (up to 10,000 characters).");
    }
    if (!complaintCategories.includes(category) || !complaintPriorities.includes(priority)) {
      return sendError(res, 400, "Choose a valid complaint category and priority.");
    }
    if (location != null && (typeof location !== "string" || location.length > 255)) {
      return sendError(res, 400, "Location must be 255 characters or fewer.");
    }
    if (anonymous != null && typeof anonymous !== "boolean") {
      return sendError(res, 400, "Anonymous must be true or false.");
    }
    if (subcategory != null && (typeof subcategory !== "string" || subcategory.length > 64)) {
      return sendError(res, 400, "Subcategory must be 64 characters or fewer.");
    }
    const [slaRows] = await pool.execute("SELECT hours FROM sla_settings WHERE category = ?", [category]);
    const slaHours = Number(slaRows[0]?.hours) || 24;
    const createdAt = new Date();
    const id = await saveComplaint({
      title: title.trim(), category, subcategory: subcategory || "", priority,
      location: location?.trim() || "", description: description.trim(), anonymous: Boolean(anonymous),
      status: "Pending", assignedRole: "Admin", assignedAuthorityId: null,
      assignedDepartment: category, escalationLevel: 0, slaHours,
      dueAt: new Date(createdAt.getTime() + slaHours * 60 * 60 * 1000),
      adminNote: "", adminAttention: false, upvotes: [], createdAt,
      studentId: anonymous ? "" : req.dbUser.user_id,
      ownerUserId: req.dbUser.user_id,
    });
    await recordComplaintEvent({
      complaintId: id,
      actorUserId: req.dbUser.user_id,
      eventType: "created",
      newStatus: "Pending",
    });
    res.status(201).json({ complaint: await getComplaint(id) });
  } catch (cause) {
    if (cause.status) return sendError(res, cause.status, cause.message);
    next(cause);
  }
});

app.patch("/api/complaints/:id", requireAuth, async (req, res, next) => {
  try {
    const existing = await getComplaint(req.params.id);
    if (!existing) return sendError(res, 404, "Complaint not found.");
    const role = displayValue(req.dbUser.role);
    const changes = req.body || {};
    if (role === "Student") {
      if (!await isComplaintOwnedByUser(existing.id, req.dbUser.user_id)) return sendError(res, 403, "You can update only your own complaints.");
      const requestedStatus = String(changes.status || "");
      const now = new Date();
      let studentChanges;

      if (requestedStatus === "Cancelled" && existing.status === "Pending") {
        studentChanges = { status: "Cancelled", cancelledAt: now, needsConfirmation: false };
      } else if (requestedStatus === "Closed" && ["Awaiting Confirmation", "Resolved"].includes(existing.status)) {
        studentChanges = { status: "Closed", confirmedAt: now, needsConfirmation: false };
      } else if (requestedStatus === "Reopened" && ["Awaiting Confirmation", "Resolved", "Closed"].includes(existing.status)) {
        studentChanges = {
          status: "Reopened",
          assignedRole: existing.assignedAuthorityUserId ? "Authority" : "Admin",
          escalationLevel: Math.max(1, Number(existing.escalationLevel) || 0),
          reopenedAt: now,
          dueAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          needsConfirmation: false,
          adminNote: "Student requested that the issue be reopened.",
        };
      } else {
        return sendError(res, 400, "That complaint status change is not allowed.");
      }

      await saveComplaint({ ...existing, ...studentChanges }, existing.id);
      await recordComplaintEvent({
        complaintId: existing.id,
        actorUserId: req.dbUser.user_id,
        eventType: "status_changed",
        oldStatus: existing.status,
        newStatus: studentChanges.status,
        note: studentChanges.adminNote || null,
      });
      return res.json({ complaint: await getComplaint(existing.id) });
    } else if (role === "Authority") {
      if (Number(existing.assignedAuthorityUserId) !== req.dbUser.user_id) return sendError(res, 403, "You can update only complaints assigned to your account.");
      if (Object.keys(changes).some((key) => !["status", "adminNote", "resolvedAt", "resolvedBy", "resolvedByEmail", "needsConfirmation"].includes(key))) {
        return sendError(res, 403, "Authorities can update status and resolution notes only.");
      }
      if ("status" in changes && !["Pending", "In Progress", "Awaiting Confirmation"].includes(changes.status)) {
        return sendError(res, 400, "Choose Pending, In Progress, or Awaiting Confirmation.");
      }
      if ("adminNote" in changes && (typeof changes.adminNote !== "string" || changes.adminNote.length > 5000)) {
        return sendError(res, 400, "Resolution notes must be 5,000 characters or fewer.");
      }
      if ("needsConfirmation" in changes && typeof changes.needsConfirmation !== "boolean") {
        return sendError(res, 400, "needsConfirmation must be true or false.");
      }
      if (changes.status === "Awaiting Confirmation" && changes.needsConfirmation !== true) {
        return sendError(res, 400, "A resolved complaint must be awaiting student confirmation.");
      }
    } else if (role !== "Admin") {
      return sendError(res, 403, "This account cannot update complaints.");
    }
    await saveComplaint({ ...existing, ...changes }, existing.id);
    if (changes.status && changes.status !== existing.status) {
      await recordComplaintEvent({
        complaintId: existing.id,
        actorUserId: req.dbUser.user_id,
        eventType: "status_changed",
        oldStatus: existing.status,
        newStatus: changes.status,
        note: changes.adminNote || null,
      });
    }
    res.json({ complaint: await getComplaint(existing.id) });
  } catch (cause) {
    if (cause.status) return sendError(res, cause.status, cause.message);
    next(cause);
  }
});

app.get("/api/complaints/:id/feedback", requireAuth, async (req, res, next) => {
  try {
    if (displayValue(req.dbUser.role) !== "Student") return sendError(res, 403, "Only students can view complaint feedback.");
    const [rows] = await pool.execute(
      `SELECT c.complaint_id, c.title, c.status, c.category, c.created_at,
              f.rating, f.comment, f.created_at AS feedback_created_at, f.updated_at AS feedback_updated_at
       FROM complaints c
       LEFT JOIN complaint_feedback f ON f.complaint_id = c.complaint_id AND f.student_id = ?
       WHERE c.complaint_id = ? AND (c.owner_user_id = ? OR c.student_id = ?)
       LIMIT 1`,
      [req.dbUser.user_id, req.params.id, req.dbUser.user_id, req.dbUser.user_id],
    );
    if (!rows.length) return sendError(res, 404, "Complaint not found.");
    const row = rows[0];
    const feedback = row.rating == null ? null : {
      rating: Number(row.rating), comment: row.comment,
      createdAt: asIso(row.feedback_created_at), updatedAt: asIso(row.feedback_updated_at),
    };
    res.json({
      complaint: { id: row.complaint_id, title: row.title, category: displayValue(row.category), status: displayValue(row.status) },
      eligible: ["Resolved", "Awaiting Confirmation", "Closed"].includes(displayValue(row.status)),
      feedback,
    });
  } catch (cause) {
    next(cause);
  }
});

app.post("/api/complaints/:id/feedback", requireAuth, async (req, res, next) => {
  try {
    if (displayValue(req.dbUser.role) !== "Student") return sendError(res, 403, "Only students can leave complaint feedback.");
    if (!await isComplaintOwnedByUser(req.params.id, req.dbUser.user_id)) return sendError(res, 404, "Complaint not found.");
    const rating = Number(req.body?.rating);
    const comment = req.body?.comment == null ? "" : req.body.comment;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return sendError(res, 400, "Choose a rating from 1 to 5 stars.");
    if (typeof comment !== "string" || comment.length > 2000) return sendError(res, 400, "Feedback must be 2,000 characters or fewer.");
    const [complaints] = await pool.execute(
      "SELECT status FROM complaints WHERE complaint_id = ? AND (owner_user_id = ? OR student_id = ?) LIMIT 1",
      [req.params.id, req.dbUser.user_id, req.dbUser.user_id],
    );
    if (!complaints.length) return sendError(res, 404, "Complaint not found.");
    if (!["Resolved", "Awaiting Confirmation", "Closed"].includes(displayValue(complaints[0].status))) {
      return sendError(res, 409, "You can leave feedback after the complaint has been resolved.");
    }
    await pool.execute(
      `INSERT INTO complaint_feedback (complaint_id, student_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment), updated_at = CURRENT_TIMESTAMP`,
      [req.params.id, req.dbUser.user_id, rating, comment.trim()],
    );
    const [savedRows] = await pool.execute(
      "SELECT rating, comment, created_at, updated_at FROM complaint_feedback WHERE complaint_id = ?",
      [req.params.id],
    );
    const saved = savedRows[0];
    res.json({ feedback: {
      rating: Number(saved.rating), comment: saved.comment,
      createdAt: asIso(saved.created_at), updatedAt: asIso(saved.updated_at),
    } });
  } catch (cause) {
    next(cause);
  }
});

app.delete("/api/complaints/:id", requireRole("Admin"), async (req, res, next) => {
  try {
    const [result] = await pool.execute("DELETE FROM complaints WHERE complaint_id = ?", [req.params.id]);
    if (!result.affectedRows) return sendError(res, 404, "Complaint not found.");
    res.status(204).end();
  } catch (cause) {
    next(cause);
  }
});

app.get("/api/sla-settings", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT category, hours FROM sla_settings");
    res.json({ settings: Object.fromEntries(rows.map(({ category, hours }) => [category, hours])) });
  } catch (cause) {
    next(cause);
  }
});

app.put("/api/sla-settings", requireRole("Admin"), async (req, res, next) => {
  try {
    const entries = Object.entries(req.body?.settings || {});
    if (!entries.length || entries.some(([category, hours]) => !complaintCategories.includes(category)
      || !Number.isInteger(Number(hours)) || Number(hours) < 1 || Number(hours) > 720)) {
      return sendError(res, 400, "Use a supported complaint category and response times from 1 to 720 hours.");
    }
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const [category, hours] of entries) {
        await connection.execute(
          "INSERT INTO sla_settings (category, hours) VALUES (?, ?) ON DUPLICATE KEY UPDATE hours = VALUES(hours)",
          [category, Number(hours)],
        );
      }
      await connection.commit();
    } catch (cause) {
      await connection.rollback();
      throw cause;
    } finally {
      connection.release();
    }
    res.json({ settings: Object.fromEntries(entries.map(([category, hours]) => [category, Number(hours)])) });
  } catch (cause) {
    next(cause);
  }
});

if (isProduction) {
  app.use(express.static(staticDirectory));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(staticDirectory, "index.html"), (cause) => { if (cause) next(cause); });
  });
}

app.use((cause, _req, res, next) => {
  console.error("API error:", cause.message);
  if (res.headersSent) return next(cause);
  res.status(500).json({ message: "The server could not complete the request." });
});

app.listen(port, () => {
  console.log(`Resolve360 API listening on http://localhost:${port}`);
  const runEscalations = () => escalateOverdueComplaints()
    .catch((cause) => console.error("Could not process overdue complaints:", cause.message));
  void runEscalations();
  setInterval(runEscalations, 60_000);
});
