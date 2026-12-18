import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import crypto from "node:crypto";
import { createDatabase } from "../server/db.js";
import { createApp } from "../server/app.js";

let db, app, student, staff;
// Random passwords for each test run: no real password is stored in the repository.
const STUDENT_PW = crypto.randomBytes(12).toString("hex");
const STAFF_PW = crypto.randomBytes(12).toString("hex");
const login = async (agent, email, password) => {
  const res = await agent.post("/api/auth/login").send({ email, password });
  assert.equal(res.status, 200);
  return res;
};
before(() => {
  db = createDatabase(":memory:", { studentPassword: STUDENT_PW, staffPassword: STAFF_PW });
  app = createApp({ db, sessionSecret: "test-secret" });
  student = request.agent(app);
  staff = request.agent(app);
});
after(() => db.close());

test("J1: signed-in user can browse and filter requests", async () => {
  await login(student, "nouran.ahmed13@msa.edu.eg", STUDENT_PW);
  const res = await student.get("/api/requests?building=A&category=projector");
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.requests));
  assert.ok(res.body.requests.every((r) => r.building_code === "A" && r.category === "projector"));
});

test("J1 negative: invalid filter returns 400", async () => {
  const res = await student.get("/api/requests?status=done");
  assert.equal(res.status, 400);
});

test("J2: student creates a persistent request and history row", async () => {
  const res = await student.post("/api/requests").send({
    building: "A", room: "102", category: "wifi", priority: "High",
    title: "Wi-Fi keeps disconnecting", description: "The connection drops repeatedly during lectures."
  });
  assert.equal(res.status, 201);
  const id = res.body.request.id;
  assert.equal(res.body.request.reporter_id, 1);
  assert.equal(res.body.request.history.length, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM requests WHERE id=?").get(id).n, 1);
});

test("J2 negative: invalid text is rejected by server", async () => {
  const beforeCount = db.prepare("SELECT COUNT(*) AS n FROM requests").get().n;
  const res = await student.post("/api/requests").send({
    building: "A", room: "201", category: "lighting", priority: "Low",
    title: "Bad", description: "short"
  });
  assert.equal(res.status, 400);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM requests").get().n, beforeCount);
});

test("J2 business rule: duplicate open room/category returns 409", async () => {
  const res = await student.post("/api/requests").send({
    building: "A", room: "101", category: "projector", priority: "Low",
    title: "Another projector issue", description: "The projector is still not working in this room."
  });
  assert.equal(res.status, 409);
  assert.ok(res.body.existingRequest.id);
});

test("J3: student is forbidden from changing status", async () => {
  const existing = db.prepare("SELECT id FROM requests WHERE status='New' LIMIT 1").get();
  const res = await student.patch(`/api/requests/${existing.id}/status`).send({ status: "Assigned", note: "Please assign this." });
  assert.equal(res.status, 403);
});

test("J3: staff must follow transition order and provide a resolution note", async () => {
  await login(staff, "ahmed.ayoub@msa.edu.eg", STAFF_PW);
  const created = await student.post("/api/requests").send({
    building: "B", room: "105", category: "furniture", priority: "Medium",
    title: "Desk needs repair", description: "A desk is unstable and needs maintenance."
  });
  const id = created.body.request.id;
  const skip = await staff.patch(`/api/requests/${id}/status`).send({ status: "Resolved", note: "Fixed." });
  assert.equal(skip.status, 409);
  const assigned = await staff.patch(`/api/requests/${id}/status`).send({ status: "Assigned", note: "Assigned to technician." });
  assert.equal(assigned.status, 200);
  const progress = await staff.patch(`/api/requests/${id}/status`).send({ status: "In progress", note: "Inspection started." });
  assert.equal(progress.status, 200);
  const noNote = await staff.patch(`/api/requests/${id}/status`).send({ status: "Resolved", note: "ok" });
  assert.equal(noNote.status, 400);
  const resolved = await staff.patch(`/api/requests/${id}/status`).send({ status: "Resolved", note: "Replaced the damaged desk support." });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.request.history.length, 4);
});

test("Unauthenticated API access returns 401", async () => {
  const anonymous = request(app);
  const res = await anonymous.get("/api/requests");
  assert.equal(res.status, 401);
});

test("Regression: malformed JSON returns 400 and an oversized body returns 413 (not 500)", async () => {
  const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad json");
  assert.equal(bad.status, 400);
  const big = await request(app).post("/api/auth/login").set("Content-Type", "application/json")
    .send(JSON.stringify({ email: "a".repeat(40000), password: "x" }));
  assert.equal(big.status, 413);
});
