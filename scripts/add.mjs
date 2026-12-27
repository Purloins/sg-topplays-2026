// Adds one play the sync missed, such as a low-pp FL play: npm run add -- SCORE_ID
import { config } from "../lib/config.mjs";
import { db, osuClient, save, toPlay } from "./common.mjs";

const id = process.argv[2]?.match(/(\d+)\/?$/)?.[1];
if (!id) {
  console.error("Usage: npm run add -- SCORE_ID (or the score's link)");
  process.exit(1);
}
const get = await osuClient();
const score = await get(`/scores/${id}`);
if (!score) throw new Error("osu! has no score with that ID.");
const beatmap = await get(`/beatmaps/${score.beatmap_id ?? score.beatmap.id}`);
const user = await get(`/users/${score.user_id}`, { key: "id" });
if (!beatmap || !user) throw new Error("osu! did not return the map or the player.");
if (user.country_code !== config.country) throw new Error(`${user.username} is not an ${config.country} player.`);
if ((score.ruleset_id ?? 0) !== 0) throw new Error("That is not an osu!standard play.");

const play = toPlay({ ...score, pp: score.pp ?? 0, beatmap, beatmapset: beatmap.beatmapset }, user);
if (play.year !== config.year) throw new Error(`That play was set in ${play.year}, not ${config.year}.`);
const sql = db();
await save(sql, play);
await sql.end();
console.log(`Added ${play.username} on ${play.title} [${play.version}], heat ${play.heat}.`);
