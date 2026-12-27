// Takes plays off the site: npm run hide -- play SCORE_ID, or npm run hide -- player OSU_ID
// Add --undo to bring them back.
import { db } from "./common.mjs";
const [kind, id] = process.argv.slice(2);
if (!["play", "player"].includes(kind) || !/^\d+$/.test(id ?? "")) {
  console.error("Usage: npm run hide -- play SCORE_ID | player OSU_ID [--undo]");
  process.exit(1);
}
const hidden = !process.argv.includes("--undo");
const sql = db();
const rows = kind === "play"
  ? await sql`update plays set hidden = ${hidden} where id = ${id} returning id`
  : await sql`update plays set hidden = ${hidden} where user_id = ${Number(id)} returning id`;
console.log(`${hidden ? "Hid" : "Restored"} ${rows.length} plays.`);
await sql.end();
