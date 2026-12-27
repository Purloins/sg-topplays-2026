"use client";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { config } from "@/lib/config.mjs";
import type { Play } from "@/lib/db";
import { LinkPending, Ring } from "./Loader";

const { minPicks: MIN, maxPicks: MAX } = config;
type Ctx = {
  loggedIn: boolean; open: boolean; picks: Play[]; saving: boolean; error: string; leaving: string;
  add: (play: Play) => void; move: (id: string, to: number) => void; remove: (id: string) => void;
  logIn: (returnTo?: string) => void; logOut: () => void;
};
const VoteContext = createContext<Ctx>(null!);
export const useVote = () => useContext(VoteContext);

export function LogIn() {
  const { logIn, leaving } = useVote();
  return <button className="quiet" disabled={Boolean(leaving)} onClick={() => logIn()}>{leaving ? <><Ring />Opening osu!</> : "Log in with osu!"}</button>;
}
export function LogOut() {
  const { logOut, leaving } = useVote();
  return <button className="quiet" disabled={Boolean(leaving)} onClick={logOut}>{leaving ? <><Ring />Logging out</> : "Log out"}</button>;
}

export function VoteProvider({ loggedIn, initial, open, children }: {
  loggedIn: boolean; initial: Play[]; open: boolean; children: React.ReactNode;
}) {
  const [picks, setPicks] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState("");
  const latest = useRef(initial);
  const saved = useRef(initial);
  const busy = useRef(false);

  // Coming back with the browser's Back button restores the page as it was left.
  useEffect(() => {
    const reset = () => setLeaving("");
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // Changes show at once. Saves run one at a time, and the newest ballot always goes last.
  async function save() {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    while (latest.current !== saved.current) {
      const sending = latest.current;
      let problem = "";
      try {
        const r = await fetch("/api/vote", {
          method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ picks: sending.map((p) => p.id) }),
        });
        if (!r.ok) problem = (await r.json().catch(() => ({}))).error ?? "Your last change wasn't saved. Try again.";
      } catch {
        problem = "Your last change wasn't saved. Check your connection and try again.";
      }
      if (problem) {
        latest.current = saved.current;
        setPicks(saved.current);
        setError(problem);
      } else saved.current = sending;
    }
    busy.current = false;
    setSaving(false);
  }

  function change(next: Play[]) {
    latest.current = next;
    setPicks(next);
    setError("");
    save();
  }
  const add = (play: Play) => {
    const cur = latest.current;
    if (cur.length < MAX && !cur.some((p) => p.id === play.id)) change([...cur, play]);
  };
  const remove = (id: string) => change(latest.current.filter((p) => p.id !== id));
  const move = (id: string, to: number) => {
    const cur = latest.current, play = cur.find((p) => p.id === id);
    if (!play || to < 0 || to >= cur.length) return;
    const rest = cur.filter((p) => p.id !== id);
    change([...rest.slice(0, to), play, ...rest.slice(to)]);
  };
  const logIn = (returnTo?: string) => {
    setLeaving(returnTo ?? "/");
    signIn("osu", { redirectTo: returnTo ?? window.location.href }).catch(() => setLeaving(""));
  };
  const logOut = () => { setLeaving("/"); signOut().catch(() => setLeaving("")); };

  return (
    <VoteContext.Provider value={{ loggedIn, open, picks, saving, error, leaving, add, move, remove, logIn, logOut }}>
      {children}
      <MobileBallot />
    </VoteContext.Provider>
  );
}

function status(n: number, open: boolean) {
  if (!open) return n >= MIN ? "Voting has ended. Your ballot was counted." : "Voting has ended.";
  if (n === 0) return `Pick at least ${MIN} plays, up to ${MAX}.`;
  if (n < MIN) return `Add ${MIN - n} more for your ballot to count.`;
  return n < MAX ? `Your ballot counts. You can add ${MAX - n} more.` : "Your ballot counts, and it's full.";
}

function BallotList() {
  const { loggedIn, open, picks, saving, error, leaving, move, remove, logIn } = useVote();
  if (!loggedIn) return open ? (
    <div className="ballot-body">
      <p>Log in to rank your favourites from #1 to #{MAX}. You need at least {MIN}.</p>
      <button className="vote" disabled={Boolean(leaving)} onClick={() => logIn()}>{leaving ? <><Ring />Opening osu!</> : "Log in with osu!"}</button>
    </div>
  ) : <p className="ballot-body">Voting has ended.</p>;
  return (
    <div className="ballot-body">
      <p className="ballot-status" data-ok={picks.length >= MIN} role="status">{status(picks.length, open)}</p>
      {error && <p className="ballot-error" role="alert">{error}</p>}
      <ol>
        {picks.map((p, i) => (
          <li key={p.id}>
            <b>{i + 1}</b>
            <Link href={`/play/${p.id}`}><strong>{p.title}<LinkPending /></strong><span>{p.username}</span></Link>
            {open && (
              <span className="tools">
                <button disabled={i === 0} aria-label={`Move ${p.title} up`} onClick={() => move(p.id, i - 1)}>▲</button>
                <button disabled={i === picks.length - 1} aria-label={`Move ${p.title} down`} onClick={() => move(p.id, i + 1)}>▼</button>
                <button aria-label={`Remove ${p.title}`} onClick={() => remove(p.id)}>✕</button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {open && picks.length > 0 && <p className="ballot-foot">{saving ? <><Ring />Saving</> : `Saved. #1 earns ${MAX} points, #${MAX} earns 1.`}</p>}
    </div>
  );
}

export const BallotPanel = () => (
  <aside className="side" aria-label="Your top 10"><h2>Your top {MAX}</h2><BallotList /></aside>
);

function MobileBallot() {
  const { loggedIn, picks, saving, error } = useVote();
  const [expanded, setExpanded] = useState(false);
  if (!loggedIn) return null;
  return (
    <div className="dock">
      {(expanded || error) && <div className="sheet" id="ballot-sheet"><BallotList /></div>}
      <button className="dock-bar" aria-expanded={expanded} aria-controls="ballot-sheet" onClick={() => setExpanded(!expanded)}>
        <strong>Your top {MAX}</strong>
        <span>{saving && <Ring />}{picks.length} of {MAX}{picks.length < MIN && `, need ${MIN}`}</span>
        <span className="toggle">{expanded ? "Close" : "Open"}</span>
      </button>
    </div>
  );
}

// The button under each score.
export function PickControl({ play }: { play: Play }) {
  const { loggedIn, picks, leaving, add, move, remove, logIn } = useVote();
  const i = picks.findIndex((p) => p.id === play.id);
  const name = `${play.username} on ${play.title}`;
  const back = `/play/${play.id}`;
  if (!loggedIn) return (
    // Return to this play after login, so it can be added straight away.
    <button className="vote" disabled={Boolean(leaving)} aria-label={`Log in to vote for ${name}`} onClick={() => logIn(back)}>
      {leaving === back ? <><Ring />Opening osu!</> : "Log in to vote"}
    </button>
  );
  if (i < 0) return (
    <button className="vote" disabled={picks.length >= MAX} onClick={() => add(play)} aria-label={`Add ${name} as number ${picks.length + 1}`}>
      {picks.length >= MAX ? `Top ${MAX} is full` : `Add as #${picks.length + 1}`}
    </button>
  );
  return (
    <div className="ranked">
      <select aria-label={`Your rank for ${name}`} value={i} onChange={(e) => move(play.id, Number(e.target.value))}>
        {picks.map((p, n) => <option key={p.id} value={n}>Your #{n + 1}</option>)}
      </select>
      <button onClick={() => remove(play.id)} aria-label={`Remove ${name} from your top ${MAX}`}>Remove</button>
    </div>
  );
}
