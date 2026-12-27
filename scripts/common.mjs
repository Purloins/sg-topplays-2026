import { readFileSync, existsSync } from "node:fs";
import postgres from "postgres";
import { config, sgYear } from "../lib/config.mjs";
import { heat } from "../lib/heat.mjs";

for (const file of [".env.local", ".env"]) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}

export function need(name) {
  if (!process.env[name]) {
    console.error(`${name} is not set. Add it to .env.local.`);
    process.exit(1);
  }
  return process.env[name];
}

export const db = () => postgres(need("DATABASE_URL"), { max: 1, prepare: false, onnotice: () => {} });

const BASE = process.env.OSU_BASE ?? "https://osu.ppy.sh";
const DELAY = Number(process.env.OSU_DELAY_MS ?? 1000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function osuClient() {
  const res = await fetch(`${BASE}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: need("AUTH_OSU_ID"),
      client_secret: need("AUTH_OSU_SECRET"),
      grant_type: "client_credentials",
      scope: "public",
    }),
  });
  if (!res.ok) throw new Error(`osu! rejected the client ID or secret (HTTP ${res.status})`);
  const { access_token } = await res.json();

  return async function get(path, params = {}) {
    const url = `${BASE}/api/v2${path}?${new URLSearchParams(params)}`;
    for (let attempt = 1; attempt <= 5; attempt++) {
      await sleep(DELAY);
      let r;
      try {
        r = await fetch(url, {
          headers: { Authorization: `Bearer ${access_token}`, Accept: "application/json", "x-api-version": "20240728" },
          signal: AbortSignal.timeout(30_000),
        });
      } catch {
        await sleep(DELAY * 5 * attempt);
        continue;
      }
      if (r.status === 404) return null;
      if (r.status === 429 || r.status >= 500) {
        await sleep(DELAY * 10 * attempt);
        continue;
      }
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
      return r.json();
    }
    throw new Error(`${path}: gave up after 5 tries`);
  };
}

export function toPlay(score, player) {
  const { beatmap, beatmapset } = score;
  const mods = score.mods.map((m) => m.acronym).filter((m) => m !== "CL");
  const rate = score.mods.find((m) => m.settings?.speed_change)?.settings.speed_change ?? null;
  return {
    id: String(score.id),
    user_id: player.id,
    username: player.username,
    pp: score.pp,
    accuracy: score.accuracy,
    grade: score.rank,
    misses: score.statistics?.miss ?? 0,
    max_combo: score.max_combo ?? null,
    mods,
    rate,
    ended_at: score.ended_at,
    year: sgYear(score.ended_at),
    beatmap_id: beatmap.id,
    set_id: beatmapset.id,
    artist: beatmapset.artist,
    title: beatmapset.title,
    version: beatmap.version,
    creator: beatmapset.creator,
    map_plays: beatmapset.play_count,
    heat: heat(beatmapset.play_count, mods, rate),
  };
}

export async function save(sql, play) {
  const { id, ...rest } = play;
  await sql`insert into plays ${sql(play)}
    on conflict (id) do update set ${sql(rest)}, updated_at = now()`;
}

// Applies the current heat formula to plays the scan did not touch.
export async function rescore(sql) {
  const rows = await sql`select id, map_plays, mods, rate, heat from plays where year = ${config.year}`;
  for (const r of rows) {
    const h = heat(r.map_plays, r.mods, r.rate);
    if (h !== r.heat) await sql`update plays set heat = ${h} where id = ${r.id}`;
  }
}
