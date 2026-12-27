"use client";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { createContext, useContext, useState } from "react";
import type { Play } from "@/lib/db";

type Ctx = {
  loggedIn: boolean; open: boolean; vote: Play | null; busy: boolean;
  cast: (play: Play) => void; remove: () => void;
};
const VoteContext = createContext<Ctx>(null!);
export const useVote = () => useContext(VoteContext);

export const LogIn = () => (
  <button className="quiet" onClick={() => signIn("osu", { redirectTo: window.location.href })}>Log in with osu!</button>
);
export const LogOut = () => <button className="quiet" onClick={() => signOut()}>Log out</button>;

export function VoteProvider({ loggedIn, initial, open, children }: {
  loggedIn: boolean; initial: Play | null; open: boolean; children: React.ReactNode;
}) {
  const [vote, setVote] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(method: "POST" | "DELETE", playId?: string) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/vote", {
        method, headers: { "Content-Type": "application/json" }, body: playId && JSON.stringify({ playId }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.ok) setVote(data.vote);
      else setError(data.error ?? "Your vote wasn't saved. Try again.");
    } catch {
      setError("Your vote wasn't saved. Check your connection and try again.");
    }
    setBusy(false);
  }

  const cast = (play: Play) => {
    // Return to this play after login, so the vote is one click away.
    if (!loggedIn) signIn("osu", { redirectTo: `/play/${play.id}` });
    else send("POST", play.id);
  };

  return (
    <VoteContext.Provider value={{ loggedIn, open, vote, busy, cast, remove: () => send("DELETE") }}>
      {children}
      <div className="ballot" role="status" data-show={Boolean(vote || error)}>
        {error ? <p>{error}</p> : vote && (
          <p>
            Vote choped: <Link href={`/play/${vote.id}`}>{vote.username} on {vote.title}</Link>
          </p>
        )}
        {error
          ? <button onClick={() => setError("")}>Dismiss</button>
          : vote && open && <button disabled={busy} onClick={() => send("DELETE")}>Remove vote</button>}
      </div>
    </VoteContext.Provider>
  );
}
