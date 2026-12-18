// Runs the real server on a fresh database and records HTTP + database evidence
// for J1-J3, validation, security and persistence into evidence/.
// Usage: npm run evidence:http
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import Database from "better-sqlite3";
import crypto from "node:crypto";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dbFile = path.join(os.tmpdir(), `fixit-evidence-${Date.now()}.sqlite`);
const PORT = 3456;
// Random seed passwords for this run only, passed to the server through its environment.
const STUDENT_PW = crypto.randomBytes(12).toString("hex");
const STAFF_PW = crypto.randomBytes(12).toString("hex");
const BASE = `http://localhost:${PORT}`;
const out = {};
let results = [];
let server;

function log(file, text) { (out[file] ||= []).push(text); }
const block = (s) => "```\n" + s + "\n```";
const q = (sql, ...p) => { const db = new Database(dbFile, { readonly: true }); try { return db.prepare(sql).all(...p); } finally { db.close(); } };
const one = (sql, ...p) => q(sql, ...p)[0];

function startServer() {
  return new Promise((resolve, reject) => {
    server = spawn(process.execPath, ["server/server.js"], { cwd: root, env: { ...process.env, PORT: String(PORT), DB_FILE: dbFile, SESSION_SECRET: "evidence-secret", SEED_STUDENT_PASSWORD: STUDENT_PW, SEED_STAFF_PASSWORD: STAFF_PW } });
    server.stdout.on("data", (d) => { if (String(d).includes("running")) resolve(); });
    server.on("error", reject);
    setTimeout(() => reject(new Error("server did not start")), 8000);
  });
}
const stopServer = () => new Promise((r) => { server.once("exit", r); server.kill("SIGTERM"); });

function agent() {
  let cookie = "";
  return async (method, url, body, raw) => {
    const headers = { "Content-Type": "application/json" };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(BASE + url, { method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, headers: res.headers, body: json, setCookie: set };
  };
}

function check(file, name, method, url, sent, res, expected, extra = "") {
  const pass = res.status === expected && !extra.startsWith("FAIL");
  results.push({ name, pass, status: res.status, expected });
  const shown = JSON.stringify(res.body, null, 2);
  log(file, `### ${pass ? "PASS" : "FAIL"} - ${name}\n\n**Request:** \`${method} ${url}\`${sent !== undefined ? "\n\n" + block(typeof sent === "string" ? sent : JSON.stringify(sent, null, 2)) : ""}\n\n**Response:** ${res.status} (expected ${expected})\n\n${block(shown.length > 1500 ? shown.slice(0, 1500) + "\n... (truncated)" : shown)}\n${extra ? "\n" + extra + "\n" : ""}`);
  return pass;
}
const truth = (ok, text) => (ok ? "Database check: " : "FAIL database check: ") + text;

async function main() {
  await startServer();
  const anon = agent(), student = agent(), staff = agent();
  const count = () => one("SELECT COUNT(*) AS n FROM requests").n;

  // ---------- J1 ----------
  const F1 = "J1-browse.md";
  check(F1, "Signed-out list is refused", "GET", "/api/requests", undefined, await anon("GET", "/api/requests"), 401);
  const login = await student("POST", "/api/auth/login", { email: "nouran.ahmed13@msa.edu.eg", password: STUDENT_PW });
  check(F1, "Student signs in", "POST", "/api/auth/login", { email: "nouran.ahmed13@msa.edu.eg", password: "(hidden)" }, login, 200, `Set-Cookie: \`${login.setCookie}\``);
  let r = await student("GET", "/api/requests");
  check(F1, "List all requests", "GET", "/api/requests", undefined, r, 200, truth(r.body.requests.length === count(), `API returned ${r.body.requests.length} rows; SELECT COUNT(*) FROM requests = ${count()}`));
  r = await student("GET", "/api/requests?building=B&category=ac&status=open");
  const sqlIds = q("SELECT q.id FROM requests q JOIN buildings b ON b.id=q.building_id WHERE b.code='B' AND q.category='ac' AND q.status IN ('New','Assigned','In progress') ORDER BY q.id").map((x) => x.id);
  const apiIds = r.body.requests.map((x) => x.id).sort();
  check(F1, "Filter: Building B, Air conditioning, Open", "GET", "/api/requests?building=B&category=ac&status=open", undefined, r, 200, truth(JSON.stringify(apiIds) === JSON.stringify(sqlIds), `API ids ${JSON.stringify(apiIds)} = SQL ids ${JSON.stringify(sqlIds)}`));
  r = await student("GET", "/api/requests?q=zzzz-no-match");
  check(F1, "Search with no match returns an empty list", "GET", "/api/requests?q=zzzz-no-match", undefined, r, 200, truth(r.body.requests.length === 0, "0 rows returned"));
  check(F1, "Invalid status filter", "GET", "/api/requests?status=done", undefined, await student("GET", "/api/requests?status=done"), 400);
  check(F1, "Invalid building filter", "GET", "/api/requests?building=Z", undefined, await student("GET", "/api/requests?building=Z"), 400);
  r = await student("GET", "/api/requests/2");
  check(F1, "Request details with history", "GET", "/api/requests/2", undefined, r, 200, truth(r.body.request.history.length === one("SELECT COUNT(*) AS n FROM request_history WHERE request_id=2").n, `${r.body.request.history.length} history rows, same as the database`));
  check(F1, "Unknown request id", "GET", "/api/requests/999", undefined, await student("GET", "/api/requests/999"), 404);

  // ---------- J2 ----------
  const F2 = "J2-create.md";
  const valid = { building: "A", room: "102", category: "wifi", priority: "High", title: "Wi-Fi keeps disconnecting", description: "The connection drops repeatedly during lectures in this room." };
  let before = count();
  r = await student("POST", "/api/requests", valid);
  const newId = r.body.request?.id;
  const row = one("SELECT id,status,reporter_id,title FROM requests WHERE id=?", newId);
  const hist = q("SELECT to_status,note FROM request_history WHERE request_id=?", newId);
  check(F2, "Valid request is created", "POST", "/api/requests", valid, r, 201, truth(count() === before + 1 && row?.reporter_id === 1 && row?.status === "New" && hist.length === 1, `count ${before} -> ${count()}; stored row ${JSON.stringify(row)}; history ${JSON.stringify(hist)}`));
  const bad = [
    ["Missing fields", { building: "A", title: "Broken door" }],
    ["Title too short", { ...valid, room: "201", title: "Bad" }],
    ["Description too short", { ...valid, room: "201", description: "short" }],
    ["Category not allowed", { ...valid, room: "201", category: "elevator" }],
    ["Priority not allowed", { ...valid, room: "201", priority: "Urgent" }],
    ["Room does not belong to the building", { ...valid, building: "A", room: "Auditorium" }],
    ["Building does not exist", { ...valid, building: "Z", room: "101" }],
  ];
  for (const [name, body] of bad) {
    before = count();
    r = await student("POST", "/api/requests", body);
    check(F2, name, "POST", "/api/requests", body, r, 400, truth(count() === before, `count unchanged (${before})`));
  }
  before = count();
  const dup = { building: "A", room: "101", category: "projector", priority: "Low", title: "Projector still broken", description: "The projector in room 101 still does not turn on." };
  r = await student("POST", "/api/requests", dup);
  check(F2, "Duplicate open request (same room and category)", "POST", "/api/requests", dup, r, 409, truth(count() === before, `count unchanged (${before}); existing request #${r.body.existingRequest?.id}`));
  await staff("POST", "/api/auth/login", { email: "ahmed.ayoub@msa.edu.eg", password: STAFF_PW });
  before = count();
  check(F2, "Staff cannot create a request", "POST", "/api/requests", { ...valid, room: "201" }, await staff("POST", "/api/requests", { ...valid, room: "201" }), 403, truth(count() === before, "count unchanged"));
  const spoof = { ...valid, room: "Lab 1", category: "lighting", title: "Lights flickering", reporter_id: 2 };
  r = await student("POST", "/api/requests", spoof);
  check(F2, "A reporter_id in the body is ignored", "POST", "/api/requests", spoof, r, 201, truth(one("SELECT reporter_id FROM requests WHERE id=?", r.body.request.id).reporter_id === 1, "stored reporter_id = 1 (the signed-in student), not 2"));

  // ---------- J3 ----------
  const F3 = "J3-update.md";
  const st = () => one("SELECT status FROM requests WHERE id=?", newId).status;
  const hc = () => one("SELECT COUNT(*) AS n FROM request_history WHERE request_id=?", newId).n;
  let s0 = st(), h0 = hc();
  check(F3, "Student cannot change status", "PATCH", `/api/requests/${newId}/status`, { status: "Assigned", note: "Please assign" }, await student("PATCH", `/api/requests/${newId}/status`, { status: "Assigned", note: "Please assign" }), 403, truth(st() === s0 && hc() === h0, `status still ${st()}, history still ${hc()} rows`));
  check(F3, "Signed-out user cannot change status", "PATCH", `/api/requests/${newId}/status`, { status: "Assigned", note: "x" }, await anon("PATCH", `/api/requests/${newId}/status`, { status: "Assigned", note: "x" }), 401, truth(st() === s0, `status still ${st()}`));
  check(F3, "Skipping a step (New -> Resolved)", "PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "Fixed it" }, await staff("PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "Fixed it" }), 409, truth(st() === s0 && hc() === h0, `status still ${st()}`));
  check(F3, "A note is required", "PATCH", `/api/requests/${newId}/status`, { status: "Assigned", note: "" }, await staff("PATCH", `/api/requests/${newId}/status`, { status: "Assigned", note: "" }), 400, truth(st() === s0, `status still ${st()}`));
  for (const [to, note] of [["Assigned", "Assigned to the network technician."], ["In progress", "Access point is being checked."]]) {
    r = await staff("PATCH", `/api/requests/${newId}/status`, { status: to, note });
    const last = one("SELECT h.to_status,h.note,u.role FROM request_history h JOIN users u ON u.id=h.actor_id WHERE request_id=? ORDER BY h.id DESC LIMIT 1", newId);
    check(F3, `Staff moves request to ${to}`, "PATCH", `/api/requests/${newId}/status`, { status: to, note }, r, 200, truth(st() === to && last.to_status === to, `stored status ${st()}; newest history row ${JSON.stringify(last)}`));
  }
  s0 = st();
  check(F3, "Resolution note too short", "PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "ok" }, await staff("PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "ok" }), 400, truth(st() === s0, `status still ${st()}`));
  r = await staff("PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "Replaced the faulty access point." });
  check(F3, "Staff resolves with a note", "PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "Replaced the faulty access point." }, r, 200, truth(st() === "Resolved" && hc() === 4, `stored status ${st()}; ${hc()} history rows: ${JSON.stringify(q("SELECT from_status,to_status FROM request_history WHERE request_id=? ORDER BY id", newId))}`));
  check(F3, "No step after Resolved", "PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "Again please" }, await staff("PATCH", `/api/requests/${newId}/status`, { status: "Resolved", note: "Again please" }), 409);

  // ---------- Cancel ----------
  const F4 = "cancel-delete.md";
  check(F4, "Student cannot cancel a request that is not New", "DELETE", "/api/requests/2", undefined, await student("DELETE", "/api/requests/2"), 403, truth(!!one("SELECT id FROM requests WHERE id=2"), "request #2 still stored"));
  check(F4, "Staff cannot cancel", "DELETE", "/api/requests/1", undefined, await staff("DELETE", "/api/requests/1"), 403);
  const own = { building: "C", room: "Study Room 1", category: "furniture", priority: "Low", title: "Wobbly study table", description: "One table in the study room is wobbly." };
  const created = await student("POST", "/api/requests", own);
  const cid = created.body.request.id;
  r = await student("DELETE", `/api/requests/${cid}`);
  check(F4, `Owner cancels own New request #${cid}`, "DELETE", `/api/requests/${cid}`, undefined, r, 200, truth(!one("SELECT id FROM requests WHERE id=?", cid) && one("SELECT COUNT(*) AS n FROM request_history WHERE request_id=?", cid).n === 0, "row deleted and its history deleted too (ON DELETE CASCADE): no record of the cancellation is kept"));

  // ---------- Security ----------
  const F5 = "security.md";
  before = count();
  r = await student("GET", "/api/requests?q=" + encodeURIComponent("' OR 1=1 --"));
  check(F5, "SQL injection text in search", "GET", "/api/requests?q=' OR 1=1 --", undefined, r, 200, truth(r.body.requests.length === 0 && count() === before, `0 rows returned (the text is a parameter, not SQL); all ${count()} rows still stored`));
  const xss = { building: "C", room: "Lab 2", category: "lighting", priority: "Low", title: "<img src=x onerror=alert(1)>", description: "<script>alert('xss')</script> lights are off" };
  r = await student("POST", "/api/requests", xss);
  check(F5, "Script text is stored as plain text", "POST", "/api/requests", xss, r, 201, truth(one("SELECT title FROM requests WHERE id=?", r.body.request.id).title === xss.title, `stored exactly as typed; the browser escapes it (see ui/xss-shown-as-text.png). XSS request id = ${r.body.request.id}`));
  const hashes = q("SELECT email, substr(password_hash,1,7) AS start, length(password_hash) AS len FROM users");
  const okHash = hashes.every((h) => h.start.startsWith("$2") && h.len === 60);
  log(F5, `### ${okHash ? "PASS" : "FAIL"} - Passwords are stored as bcrypt hashes\n\n${block(JSON.stringify(hashes, null, 2))}\n`);
  results.push({ name: "Passwords hashed", pass: okHash, status: "-", expected: "-" });
  const h = (await anon("GET", "/api/auth/me")).headers;
  const hdr = ["x-frame-options", "x-content-type-options", "referrer-policy", "strict-transport-security", "content-security-policy", "x-powered-by"].map((k) => `${k}: ${h.get(k) ?? "(not set)"}`).join("\n");
  log(F5, `### Response headers on GET /api/auth/me\n\n${block(hdr)}\n\nContent-Security-Policy is not set because helmet is configured with contentSecurityPolicy: false (see open defects).\n`);
  log(F5, `### Session cookie\n\n${block(login.setCookie)}\n\nHttpOnly and SameSite=Lax are set; Secure is added when NODE_ENV=production.\n`);
  const tries = [];
  for (let i = 1; i <= 10; i++) tries.push((await anon("POST", "/api/auth/login", { email: "nouran.ahmed13@msa.edu.eg", password: "wrong" + i })).status);
  log(F5, `### OPEN DEFECT - No limit on failed sign-in attempts\n\n10 wrong passwords in a row:\n\n${block(tries.join(" "))}\n\nAll ten return 401; none is blocked (no 429).\n`);
  check(F5, "Malformed JSON (after the fix)", "POST", "/api/auth/login", "{bad json", await anon("POST", "/api/auth/login", undefined, "{bad json"), 400);
  check(F5, "Body over 30 KB (after the fix)", "POST", "/api/auth/login", "(40 KB body)", await anon("POST", "/api/auth/login", undefined, JSON.stringify({ email: "a".repeat(40000), password: "x" })), 413);

  // ---------- Persistence ----------
  const F6 = "restart-proof.md";
  const keep = { building: "B", room: "Auditorium", category: "plumbing", priority: "Medium", title: "Leaking pipe near the stage", description: "Water is dripping from a pipe next to the stage." };
  r = await student("POST", "/api/requests", keep);
  const pid = r.body.request.id;
  log(F6, `1. Created request #${pid}: ${r.status}\n`);
  await stopServer();
  let refused = "refused";
  try { await fetch(BASE + "/api/health"); refused = "still answering"; } catch { /* expected */ }
  log(F6, `2. Server stopped. GET /api/health -> connection ${refused}\n`);
  await startServer();
  const again = agent();
  await again("POST", "/api/auth/login", { email: "nouran.ahmed13@msa.edu.eg", password: STUDENT_PW });
  r = await again("GET", `/api/requests/${pid}`);
  const okP = r.status === 200 && r.body.request.title === keep.title && refused === "refused";
  log(F6, `3. Server started again (no seeding of existing data). GET /api/requests/${pid} -> ${r.status}, title "${r.body.request?.title}"\n\n${okP ? "PASS" : "FAIL"}: the request survived the restart because it is stored in the SQLite file, not in memory.\n`);
  results.push({ name: "Data survives restart", pass: okP, status: r.status, expected: 200 });
  await stopServer();

  // ---------- write ----------
  const dir = path.join(root, "evidence", "http");
  fs.mkdirSync(dir, { recursive: true });
  for (const [file, parts] of Object.entries(out)) fs.writeFileSync(path.join(dir, file), `# ${file.replace(".md", "")}\n\nRecorded ${new Date().toISOString()} against the real server (fresh database).\n\n` + parts.join("\n"));
  const passed = results.filter((x) => x.pass).length;
  const summary = results.map((x) => `${x.pass ? "PASS" : "FAIL"}  ${x.name}  (${x.status}, expected ${x.expected})`).join("\n");
  fs.writeFileSync(path.join(dir, "SUMMARY.txt"), `${passed}/${results.length} checks passed\n\n${summary}\n`);
  console.log(summary + `\n\n${passed}/${results.length} checks passed`);
  fs.rmSync(dbFile, { force: true }); fs.rmSync(dbFile + "-wal", { force: true }); fs.rmSync(dbFile + "-shm", { force: true });
  process.exit(passed === results.length ? 0 : 1);
}
main().catch(async (e) => { console.error(e); try { server?.kill(); } catch {} process.exit(1); });
