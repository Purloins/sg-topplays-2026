// Reads every scanned player's best plays and saves the ones set this year.
import { config } from "../lib/config.mjs";
import { db, osuClient, rescore, save, toPlay } from "./common.mjs";

const sql = db();
const get = await osuClient();

const players = [];
for (let page = 1; players.length < config.playersToScan; page++) {
  const data = await get("/rankings/osu/performance", { country: config.country, "cursor[page]": page });
  if (!data?.ranking?.length) break;
  players.push(...data.ranking.map((r) => ({ id: r.user.id, username: r.user.username })));
  if (!data.cursor) break;
}
players.length = Math.min(players.length, config.playersToScan);
if (!players.length) throw new Error("The ranking came back empty.");
console.log(`Reading ${players.length} players. This takes about ${Math.ceil((players.length * 2) / 60)} minutes or more.`);

let saved = 0;
const failed = [];
for (const [i, player] of players.entries()) {
  try {
    for (let offset = 0; offset < 200; offset += 100) {
      const scores = (await get(`/users/${player.id}/scores/best`, { mode: "osu", limit: 100, offset })) ?? [];
      for (const s of scores) {
        if (s.pp == null) continue;
        const play = toPlay(s, player);
        if (play.year !== config.year) continue;
        await save(sql, play);
        saved++;
      }
      if (scores.length < 100) break;
    }
  } catch (e) {
    failed.push(player.username);
    console.error(`  ${player.username}: ${e.message}`);
  }
  if ((i + 1) % 25 === 0) console.log(`  ${i + 1}/${players.length} players, ${saved} plays from ${config.year}`);
}
await rescore(sql);
await sql.end();
console.log(`Saved ${saved} plays from ${config.year}.`);
if (failed.length) {
  console.error(`Could not read ${failed.length}: ${failed.join(", ")}`);
  if (failed.length > players.length / 10) process.exit(1);
}
