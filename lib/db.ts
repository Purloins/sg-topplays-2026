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

const cols = () => sql()`id, user_id, username, pp, accuracy, grade, misses, max_combo, mods, rate, ended_at,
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

export async function getVote(voterId: number) {
  const rows = await sql()`select p.id from votes v join plays p on p.id = v.play_id
    where v.year = ${config.year} and v.voter_id = ${voterId} and not p.hidden`;
  return rows[0] ? getPlay(rows[0].id) : null;
}

export async function getResults() {
  const rows = await sql()`
    select ${cols()}, count::int from plays
    join (select play_id, count(*) from votes where year = ${config.year} group by play_id) v on v.play_id = plays.id
    where not hidden order by count desc, pp desc limit 50`;
  return clean(rows) as (Play & { count: number })[];
}
