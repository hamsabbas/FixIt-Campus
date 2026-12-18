import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultFile = path.resolve(here, "../data/fixit-campus.sqlite");

export function createDatabase(
  filename = process.env.DB_FILE ? path.resolve(process.cwd(), process.env.DB_FILE) : defaultFile,
  { studentPassword = process.env.SEED_STUDENT_PASSWORD, staffPassword = process.env.SEED_STAFF_PASSWORD } = {}
) {
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = new Database(filename);
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student','staff')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_id INTEGER NOT NULL REFERENCES buildings(id),
      room_code TEXT NOT NULL,
      UNIQUE(building_id, room_code)
    );
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_id INTEGER NOT NULL REFERENCES buildings(id),
      room_id INTEGER NOT NULL REFERENCES rooms(id),
      category TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('Low','Medium','High')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New','Assigned','In progress','Resolved')),
      reporter_id INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS request_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      actor_id INTEGER NOT NULL REFERENCES users(id),
      from_status TEXT,
      to_status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
    CREATE INDEX IF NOT EXISTS idx_requests_room_category ON requests(room_id, category, status);
  `);

  const userCount = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
  if (userCount === 0) {
    // Seed passwords come from .env (never from the code), so no password is committed to Git.
    if (!studentPassword || !staffPassword || studentPassword.length < 8 || staffPassword.length < 8) {
      db.close();
      throw new Error("Set SEED_STUDENT_PASSWORD and SEED_STAFF_PASSWORD (at least 8 characters each) in .env before the first start. See README.");
    }
    const insertUser = db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)");
    insertUser.run("Nouran Ahmed", "nouran.ahmed13@msa.edu.eg", bcrypt.hashSync(studentPassword, 10), "student");
    insertUser.run("Hams Abbas", "hams.abbas@msa.edu.eg", bcrypt.hashSync(studentPassword, 10), "student");
    insertUser.run("Ahmed Ayoub", "ahmed.ayoub@msa.edu.eg", bcrypt.hashSync(staffPassword, 10), "staff");
  }

  const buildingCount = db.prepare("SELECT COUNT(*) AS n FROM buildings").get().n;
  if (buildingCount === 0) {
    const addBuilding = db.prepare("INSERT INTO buildings(code,name) VALUES(?,?)");
    const addRoom = db.prepare("INSERT INTO rooms(building_id,room_code) VALUES(?,?)");
    for (const [code, name, rooms] of [
      ["A", "Engineering Building", ["101", "102", "201", "Lab 1"]],
      ["B", "Main Academic Building", ["105", "202", "Auditorium"]],
      ["C", "Library Building", ["Ground Floor", "Study Room 1", "Lab 2"]]
    ]) {
      const result = addBuilding.run(code, name);
      for (const room of rooms) addRoom.run(result.lastInsertRowid, room);
    }
  }

  const requestCount = db.prepare("SELECT COUNT(*) AS n FROM requests").get().n;
  if (requestCount === 0) {
    const student = db.prepare("SELECT id FROM users WHERE email='nouran.ahmed13@msa.edu.eg'").get();
    const student2 = db.prepare("SELECT id FROM users WHERE email='hams.abbas@msa.edu.eg'").get();
    const roomA = db.prepare("SELECT r.id, r.building_id FROM rooms r JOIN buildings b ON b.id=r.building_id WHERE b.code='A' AND r.room_code='101'").get();
    const roomB = db.prepare("SELECT r.id, r.building_id FROM rooms r JOIN buildings b ON b.id=r.building_id WHERE b.code='B' AND r.room_code='202'").get();
    const add = db.prepare(`INSERT INTO requests(building_id,room_id,category,priority,title,description,status,reporter_id)
      VALUES(?,?,?,?,?,?,?,?)`);
    const first = add.run(roomA.building_id, roomA.id, "projector", "High", "Projector is not turning on", "The projector in this classroom does not respond when the power button is pressed.", "New", student.id);
    const second = add.run(roomB.building_id, roomB.id, "ac", "Medium", "Air conditioning is not cooling", "The AC is running but the room remains warm during lectures.", "In progress", student2.id);
    const history = db.prepare("INSERT INTO request_history(request_id,actor_id,from_status,to_status,note) VALUES(?,?,?,?,?)");
    history.run(first.lastInsertRowid, student.id, null, "New", "Request submitted");
    history.run(second.lastInsertRowid, student2.id, null, "New", "Request submitted");
    const staff = db.prepare("SELECT id FROM users WHERE role='staff' LIMIT 1").get();
    history.run(second.lastInsertRowid, staff.id, "New", "Assigned", "Assigned to maintenance team");
    history.run(second.lastInsertRowid, staff.id, "Assigned", "In progress", "Inspection started");
  }

  return db;
}
