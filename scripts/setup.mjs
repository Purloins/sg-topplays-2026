import { readFileSync } from "node:fs";
import { db } from "./common.mjs";
const sql = db();
await sql.unsafe(readFileSync(new URL("../lib/schema.sql", import.meta.url), "utf8"));
console.log("Database tables are ready.");
await sql.end();
