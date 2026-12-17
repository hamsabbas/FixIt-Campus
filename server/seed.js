import "dotenv/config";
import { createDatabase } from "./db.js";
const db = createDatabase();
console.log("FixIt Campus database is ready and sample data is present.");
db.close();
