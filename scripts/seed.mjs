// Loads a few real 2026 plays so you can try the site before the first full sync.
import { readFileSync } from "node:fs";
import { db, save } from "./common.mjs";
import { sgYear } from "../lib/config.mjs";
import { heat } from "../lib/heat.mjs";
const plays = JSON.parse(readFileSync(new URL("../data/sample.json", import.meta.url), "utf8"));
const sql = db();
for (const p of plays) await save(sql, { ...p, year: sgYear(p.ended_at), heat: heat(p.map_plays, p.mods, p.rate) });
console.log(`Loaded ${plays.length} sample plays.`);
await sql.end();
