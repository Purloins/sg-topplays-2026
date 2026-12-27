"use client";
import Link from "next/link";
import type { Play } from "@/lib/db";
import { formatDay } from "@/lib/config.mjs";
import { LinkPending } from "./Loader";
import { PickControl, useVote } from "./Vote";

const GRADES: Record<string, string> = { XH: "Silver SS", X: "SS", SH: "Silver S", S: "S", A: "A", B: "B", C: "C", D: "D" };
const CHILLI = ["No chilli", "Less chilli", "Normal chilli", "More chilli", "Extra chilli"];
const chilliLevel = (heat: number) => Math.min(4, Math.floor(heat / 17));

const ORDER = ["EZ", "HD", "HT", "DC", "HR", "DT", "NC", "FL"];
const place = (m: string) => ORDER.indexOf(m) + 1 || 99;
const COMMON = ["HD", "HR", "DT", "NC", "SD", "PF", "NF"];

const Chilli = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 20 24" width="15" height="18" data-on={on}>
    <path className="pod" d="M6 6c4-2 9 0 9 5 0 6-5 10-13 12 5-5 4-9 3-12-.6-2 0-4 1-5Z" />
    <path className="stem" d="M9.5 6.5C9.5 4 11 2 14 1" fill="none" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

const Stat = ({ value, label, big }: { value: React.ReactNode; label: string; big?: boolean }) => (
  <div className={big ? "stat big" : "stat"}><dd>{value}</dd><dt>{label}</dt></div>
);

export function PlayRow({ play: p, result }: { play: Play; result?: { place: number; points: number; ballots: number; firsts: number } }) {
  const { picks, open } = useVote();
  const rank = result ? 0 : picks.findIndex((x) => x.id === p.id) + 1;
  const level = chilliLevel(p.heat);
  const mods = [...p.mods].sort((a, b) => place(a) - place(b));
  const n = (x: number) => x.toLocaleString("en-SG");
  const base = `https://assets.ppy.sh/beatmaps/${p.set_id}/covers/cover`;
  return (
    <article className="play" data-mine={rank > 0}>
      <div className="banner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src={`${base}@2x.jpg`} alt="" loading="lazy"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src.includes("@2x")) img.src = `${base}.jpg`;
            else img.style.visibility = "hidden";
          }} />
        {(result || rank > 0) && <span className="place"><span className="sr">{result ? "Place " : "Your pick "}</span>#{result?.place ?? rank}</span>}
        <div className="heat" data-level={level}>
          <strong><span className="sr">Heat </span>{p.heat}°</strong>
          <span>
            <span className="chillies" aria-hidden="true">{[1, 2, 3, 4].map((i) => <Chilli key={i} on={i <= level} />)}</span>
            {CHILLI[level]}
          </span>
        </div>
        <div className="title">
          <h2><Link href={`/play/${p.id}`}>{p.title}<LinkPending /></Link></h2>
          <p>{p.artist} [{p.version}]</p>
          <p className="by">
            <a href={`https://osu.ppy.sh/users/${p.user_id}`} target="_blank" rel="noreferrer">{p.username}</a>
            <span>{formatDay(p.ended_at)}</span>
          </p>
        </div>
      </div>
      <div className="strip">
        {GRADES[p.grade] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="grade" src={`/grades/${p.grade}.svg`} alt={`${GRADES[p.grade]} rank`} width={104} height={52} />
        )}
        <dl className="lead">
          {result ? <Stat big value={n(result.points)} label={result.points === 1 ? "point" : "points"} /> : <Stat big value={n(Math.round(p.pp))} label="pp" />}
          {result && <Stat value={n(result.ballots)} label={result.ballots === 1 ? "ballot" : "ballots"} />}
          {result && <Stat value={n(result.firsts)} label="ranked #1" />}
        </dl>
        <dl className="rest">
          {result && <Stat value={n(Math.round(p.pp))} label="pp" />}
          <Stat value={`${(p.accuracy * 100).toFixed(2)}%`} label="accuracy" />
          {p.max_combo != null && <Stat value={`${n(p.max_combo)}x`} label="combo" />}
          {p.misses != null && <Stat value={n(p.misses)} label={p.misses === 1 ? "miss" : "misses"} />}
          <Stat value={n(p.map_plays)} label="map plays" />
          <Stat label="mods" value={
            <span className="mods">
              {mods.length ? mods.map((m) => <b key={m} data-rare={!COMMON.includes(m)}>{m}</b>) : <b>NM</b>}
              {p.rate && <b data-rare="true">{p.rate}x</b>}
            </span>
          } />
        </dl>
        <div className="act">
          {open && !result && <PickControl play={p} />}
          <a href={`https://osu.ppy.sh/scores/${p.id}`} target="_blank" rel="noreferrer">See score on osu!</a>
        </div>
      </div>
    </article>
  );
}
