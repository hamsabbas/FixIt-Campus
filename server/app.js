import express from "express";
import session from "express-session";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const CATEGORIES = ["projector", "ac", "wifi", "lighting", "plumbing", "furniture"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["New", "Assigned", "In progress", "Resolved"];
const OPEN_STATUSES = ["New", "Assigned", "In progress"];

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const clean = (v) => typeof v === "string" ? v.trim() : "";

export function createApp({ db = createDatabase(":memory:"), sessionSecret = process.env.SESSION_SECRET || "local-development-secret-change-me" } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json({ limit: "30kb" }));
  app.use(express.urlencoded({ extended: false }));
  app.use(session({
    name: "fixit.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 4 }
  }));

  const requireAuth = (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: "Sign in is required." });
    next();
  };
  const requireRole = (role) => (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: "Sign in is required." });
    if (req.session.user.role !== role) return res.status(403).json({ error: "You do not have permission to perform this action." });
    next();
  };
  const getRequest = (id) => db.prepare(`
    SELECT q.*, b.code AS building_code, b.name AS building_name, r.room_code,
      u.name AS reporter_name
    FROM requests q JOIN buildings b ON b.id=q.building_id
    JOIN rooms r ON r.id=q.room_id JOIN users u ON u.id=q.reporter_id
    WHERE q.id=?
  `).get(id);
  const getHistory = (id) => db.prepare(`
    SELECT h.id,h.from_status,h.to_status,h.note,h.created_at,u.name AS actor_name,u.role AS actor_role
    FROM request_history h JOIN users u ON u.id=h.actor_id
    WHERE h.request_id=? ORDER BY h.id ASC
  `).all(id);
  const fullRequest = (id) => {
    const request = getRequest(id);
    return request ? { ...request, history: getHistory(id) } : null;
  };

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.get("/api/auth/me", (req, res) => res.json({ user: req.session.user || null }));

  app.post("/api/auth/login", (req, res) => {
    const email = clean(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
    const user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
    // bcrypt is imported lazily to keep authentication logic explicit.
    return import("bcryptjs").then(({ default: bcrypt }) => {
      if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: "Email or password is incorrect." });
      req.session.regenerate((err) => {
        if (err) return res.status(500).json({ error: "Could not start a secure session." });
        req.session.user = publicUser(user);
        return res.json({ user: req.session.user });
      });
    });
  });

  app.post("/api/auth/logout", requireAuth, (req, res) => {
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ error: "Could not sign out." });
      res.clearCookie("fixit.sid");
      res.json({ message: "Signed out successfully." });
    });
  });

  app.get("/api/meta", requireAuth, (_req, res) => {
    const buildings = db.prepare("SELECT id,code,name FROM buildings ORDER BY code").all();
    const rooms = db.prepare("SELECT id,building_id,room_code FROM rooms ORDER BY building_id,room_code").all();
    res.json({ buildings, rooms, categories: CATEGORIES, priorities: PRIORITIES, statuses: STATUSES });
  });

  app.get("/api/requests", requireAuth, (req, res) => {
    const { q = "", building = "", category = "", status = "", priority = "", sort = "newest" } = req.query;
    if (building && !db.prepare("SELECT id FROM buildings WHERE code=?").get(building)) return res.status(400).json({ error: "Invalid building filter." });
    if (category && !CATEGORIES.includes(category)) return res.status(400).json({ error: "Invalid category filter." });
    if (priority && !PRIORITIES.includes(priority)) return res.status(400).json({ error: "Invalid priority filter." });
    if (status && status !== "open" && !STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status filter." });
    if (!["newest", "priority"].includes(sort)) return res.status(400).json({ error: "Invalid sort option." });
    const where = [];
    const params = [];
    if (clean(q)) {
      where.push("(q.title LIKE ? OR q.description LIKE ? OR b.code LIKE ? OR r.room_code LIKE ? OR q.category LIKE ?)");
      const term = `%${clean(q)}%`; params.push(term, term, term, term, term);
    }
    if (building) { where.push("b.code=?"); params.push(building); }
    if (category) { where.push("q.category=?"); params.push(category); }
    if (status === "open") { where.push("q.status IN ('New','Assigned','In progress')"); }
    else if (status) { where.push("q.status=?"); params.push(status); }
    if (priority) { where.push("q.priority=?"); params.push(priority); }
    const order = sort === "priority" ? "CASE q.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, q.created_at DESC" : "q.created_at DESC, q.id DESC";
    const sql = `SELECT q.id,q.title,q.description,q.category,q.priority,q.status,q.created_at,q.updated_at,
      b.code AS building_code,b.name AS building_name,r.room_code,u.name AS reporter_name
      FROM requests q JOIN buildings b ON b.id=q.building_id JOIN rooms r ON r.id=q.room_id
      JOIN users u ON u.id=q.reporter_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order}`;
    res.json({ requests: db.prepare(sql).all(...params) });
  });

  app.get("/api/requests/:id", requireAuth, (req, res) => {
    const record = fullRequest(Number(req.params.id));
    if (!record) return res.status(404).json({ error: "Request not found." });
    res.json({ request: record });
  });

  app.post("/api/requests", requireRole("student"), (req, res) => {
    const body = req.body || {};
    const buildingCode = clean(body.building);
    const roomCode = clean(body.room);
    const category = clean(body.category);
    const priority = clean(body.priority);
    const title = clean(body.title);
    const description = clean(body.description);
    if (!buildingCode || !roomCode || !category || !priority || !title || !description)
      return res.status(400).json({ error: "All fields are required." });
    if (title.length < 5 || title.length > 80) return res.status(400).json({ error: "Title must be 5–80 characters." });
    if (description.length < 10 || description.length > 1000) return res.status(400).json({ error: "Description must be 10–1000 characters." });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: "Choose a valid maintenance category." });
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: "Choose a valid priority." });
    const building = db.prepare("SELECT id FROM buildings WHERE code=?").get(buildingCode);
    if (!building) return res.status(400).json({ error: "The selected building does not exist." });
    const room = db.prepare("SELECT id FROM rooms WHERE building_id=? AND room_code=?").get(building.id, roomCode);
    if (!room) return res.status(400).json({ error: "The selected room does not belong to this building." });
    const duplicate = db.prepare(`SELECT id,title,status FROM requests WHERE room_id=? AND category=? AND status IN ('New','Assigned','In progress') LIMIT 1`).get(room.id, category);
    if (duplicate) return res.status(409).json({ error: "An open request already exists for this room and category.", existingRequest: duplicate });
    const create = db.transaction(() => {
      const result = db.prepare(`INSERT INTO requests(building_id,room_id,category,priority,title,description,reporter_id)
        VALUES(?,?,?,?,?,?,?)`).run(building.id, room.id, category, priority, title, description, req.session.user.id);
      db.prepare("INSERT INTO request_history(request_id,actor_id,from_status,to_status,note) VALUES(?,?,NULL,'New','Request submitted')")
        .run(result.lastInsertRowid, req.session.user.id);
      return Number(result.lastInsertRowid);
    });
    const id = create();
    res.status(201).json({ message: `Request #${id} submitted.`, request: fullRequest(id) });
  });

  app.patch("/api/requests/:id/status", requireRole("staff"), (req, res) => {
    const id = Number(req.params.id);
    const record = getRequest(id);
    if (!record) return res.status(404).json({ error: "Request not found." });
    const nextStatus = clean(req.body?.status);
    const note = clean(req.body?.note);
    if (!STATUSES.includes(nextStatus) || !note) return res.status(400).json({ error: "A valid status and a note are required." });
    const currentIndex = STATUSES.indexOf(record.status);
    if (STATUSES[currentIndex + 1] !== nextStatus) return res.status(409).json({ error: `Invalid transition. The next status after ${record.status} is ${STATUSES[currentIndex + 1] || "none"}.` });
    if (nextStatus === "Resolved" && note.length < 5) return res.status(400).json({ error: "Please provide a meaningful resolution note (at least 5 characters)." });
    const update = db.transaction(() => {
      db.prepare("UPDATE requests SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(nextStatus, id);
      db.prepare("INSERT INTO request_history(request_id,actor_id,from_status,to_status,note) VALUES(?,?,?,?,?)")
        .run(id, req.session.user.id, record.status, nextStatus, note);
    });
    update();
    res.json({ message: "Request status updated.", request: fullRequest(id) });
  });

  app.delete("/api/requests/:id", requireRole("student"), (req, res) => {
    const id = Number(req.params.id);
    const record = getRequest(id);
    if (!record) return res.status(404).json({ error: "Request not found." });
    if (record.reporter_id !== req.session.user.id || record.status !== "New")
      return res.status(403).json({ error: "You can cancel only your own request while it is New." });
    db.prepare("DELETE FROM requests WHERE id=?").run(id);
    res.json({ message: "Your request was cancelled." });
  });

  app.use("/api", (_req, res) => res.status(404).json({ error: "API endpoint not found." }));
  app.use(express.static(path.resolve(here, "../public")));
  app.get("*", (_req, res) => res.sendFile(path.resolve(here, "../public/index.html")));
  app.use((err, _req, res, _next) => {
    // Body-parser errors are the client's fault: answer 400/413, not 500.
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "The request body is not valid JSON." });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "The request body is too large." });
    console.error("Request error:", err.message);
    res.status(500).json({ error: "An unexpected server error occurred." });
  });
  return app;
}
