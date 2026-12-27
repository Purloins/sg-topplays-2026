"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Play, Query, Sort } from "@/lib/db";
import { PlayRow } from "./PlayRow";

type Page = { plays: Play[]; more: boolean };
const SORTS: [Sort, string][] = [["pp", "Highest pp"], ["heat", "Hottest"], ["new", "Newest"]];
const MODS = [["", "Any mods"], ["NM", "No mods"], ["HD", "HD"], ["HR", "HR"], ["DT", "DT or NC"], ["FL", "FL"], ["EZ", "EZ"], ["HT", "HT"]];

export function Feed({ first, query }: { first: Page; query: Query }) {
  const [sort, setSort] = useState(query.sort);
  const [mod, setMod] = useState(query.mod);
  const [q, setQ] = useState(query.q);
  const [page, setPage] = useState(first);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const run = useRef(0);
  const skip = useRef(true);
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async (offset: number) => {
    const id = ++run.current;
    setState("loading");
    const params = new URLSearchParams();
    if (sort !== "pp") params.set("sort", sort);
    if (mod) params.set("mod", mod);
    if (q.trim()) params.set("q", q.trim());
    window.history.replaceState(null, "", params.size ? `/?${params}` : "/");
    params.set("offset", String(offset));
    try {
      const r = await fetch(`/api/plays?${params}`);
      if (!r.ok) throw new Error();
      const next: Page = await r.json();
      if (id !== run.current) return;
      setPage((cur) => {
        if (offset === 0) return next;
        const seen = new Set(cur.plays.map((p) => p.id));
        return { plays: [...cur.plays, ...next.plays.filter((p) => !seen.has(p.id))], more: next.more };
      });
      setState("idle");
    } catch {
      if (id === run.current) setState("error");
    }
  }, [sort, mod, q]);

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    const t = setTimeout(() => load(0), 200);
    return () => clearTimeout(t);
  }, [load]);

  // Load the next page shortly before the reader reaches the end.
  useEffect(() => {
    if (!page.more || state !== "idle" || !end.current) return;
    const o = new IntersectionObserver(([e]) => e.isIntersecting && load(page.plays.length), { rootMargin: "800px" });
    o.observe(end.current);
    return () => o.disconnect();
  }, [page, state, load]);

  return (
    <>
      <div className="controls">
        <div className="sorts" role="group" aria-label="Sort plays">
          {SORTS.map(([v, label]) => <button key={v} aria-pressed={sort === v} onClick={() => setSort(v)}>{label}</button>)}
        </div>
        <select aria-label="Filter by mods" value={mod} onChange={(e) => setMod(e.target.value)}>
          {MODS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
        <input type="search" aria-label="Search by player or map" placeholder="Player or map" maxLength={60}
          value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="feed" aria-busy={state === "loading"}>
          {page.plays.map((p) => <PlayRow key={p.id} play={p} />)}
          {!page.plays.length && state === "idle" && (
            <p className="note">{mod || q ? "No plays match. Try another mod or a shorter search." : "No plays have been synced yet."}</p>
          )}
          {state === "error" && (
            <p className="note">The plays didn't load. <button className="quiet" onClick={() => load(page.plays.length && page.more ? page.plays.length : 0)}>Try again</button></p>
          )}
          {state === "loading" && <p className="note">Loading plays</p>}
          <div ref={end} />
      </div>
    </>
  );
}
