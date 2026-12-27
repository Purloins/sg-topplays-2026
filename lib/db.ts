import postgres from "postgres";
import { config } from "./config.mjs";

const g = globalThis as unknown as { sql?: postgres.Sql };
export function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  return (g.sql ??= postgres(process.env.DATABASE_URL, { max: 5, prepare: false }));
}

export type Play = {
  id: string; user_id: number; username: string; pp: number; accuracy: number; grade: string; misses: number | null; max_combo: number | null;
  mods: string[]; rate: number | null; ended_at: string; beatmap_id: number; set_id: number;
  artist: string; title: string; version: string; map_plays: number; heat: number;
};
export type Sort = "pp" | "heat" | "new";
export type Query = { sort: Sort; mod: string; q: string; offset: number };
export const PAGE = 20;

const cols = () => sql()`plays.id, user_id, username, pp, accuracy, grade, misses, max_combo, mods, rate, ended_at,
  beatmap_id, set_id, artist, title, version, map_plays, heat`;
const clean = (rows: readonly postgres.Row[]) =>
  rows.map((r) => ({ ...r, ended_at: r.ended_at.toISOString() })) as Play[];

export function readQuery(p: URLSearchParams): Query {
  const sort = p.get("sort");
  return {
    sort: sort === "heat" || sort === "new" ? sort : "pp",
    mod: /^(NM|[A-Z0-9]{2})$/.test(p.get("mod") ?? "") ? p.get("mod")! : "",
    q: (p.get("q") ?? "").trim().slice(0, 60),
    offset: Math.min(100_000, Math.max(0, Math.trunc(Number(p.get("offset"))) || 0)),
  };
}

export async function listPlays({ sort, mod, q, offset }: Query) {
  const s = sql();
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const order = { pp: s`pp desc`, heat: s`heat desc, pp desc`, new: s`ended_at desc` }[sort];
  const mods = mod === "DT" ? ["DT", "NC"] : mod === "HT" ? ["HT", "DC"] : [mod];
  const rows = await s`
    select ${cols()} from plays
    where year = ${config.year} and not hidden
      ${mod === "NM" ? s`and mods = '{}'` : mod ? s`and mods && ${mods}::text[]` : s``}
      ${q ? s`and (username ilike ${like} or artist || ' ' || title || ' ' || version ilike ${like})` : s``}
    order by ${order}, id limit ${PAGE + 1} offset ${offset}`;
  return { plays: clean(rows.slice(0, PAGE)), more: rows.length > PAGE };
}

export async function getPlay(id: string) {
  if (!/^\d{1,20}$/.test(id)) return null;
  const rows = await sql()`select ${cols()} from plays where id = ${id} and year = ${config.year} and not hidden`;
  return clean(rows)[0] ?? null;
}

export async function getBallot(voterId: number) {
  const s = sql();
  const rows = await s`select ${cols()} from picks join plays on plays.id = picks.play_id
    where picks.year = ${config.year} and voter_id = ${voterId} and not hidden order by position`;
  if (rows.length) return clean(rows);
  // Someone who voted before ballots were ranked starts with that play as their #1.
  return clean(await s`select ${cols()} from plays where not hidden and id in
    (select play_id from votes where year = ${config.year} and voter_id = ${voterId})`);
}

export type Result = Play & { points: number; ballots: number; firsts: number };
export async function getResults() {
  const s = sql();
  const counted = s`select voter_id from picks where year = ${config.year} group by voter_id having count(*) >= ${config.minPicks}`;
  const [rows, [{ total }]] = await Promise.all([
    s`select ${cols()}, points, ballots, firsts from plays
      join (select play_id, sum(${config.maxPicks + 1}::int - position)::int as points, count(*)::int as ballots,
              (count(*) filter (where position = 1))::int as firsts
            from picks where year = ${config.year} and voter_id in (${counted}) group by play_id) r on r.play_id = plays.id
      where not hidden order by points desc, firsts desc, ballots desc, pp desc limit 50`,
    s`select count(*)::int as total from (${counted}) c`,
  ]);
  return { plays: clean(rows) as Result[], total: total as number };
}
