import { PlayRow } from "@/components/PlayRow";
import { auth } from "@/lib/auth";
import { config, formatDay, votingOpen } from "@/lib/config.mjs";
import { getResults } from "@/lib/db";

export default async function Results() {
  const session = await auth();
  const open = votingOpen();
  const admin = session?.osuId != null && config.adminOsuIds.includes(session.osuId);
  const results = !open || admin ? await getResults() : null;
  const ballots = `${results?.total} ${results?.total === 1 ? "ballot" : "ballots"} counted.`;
  return (
    <main className="wrap narrow">
      <section className="intro">
        <h1>Results</h1>
        <p>{!results ? `Results appear here after voting ends on ${formatDay(config.votingEndsAt)}.`
          : open ? `${ballots} Voting is still open, so only admins can see this.`
          : `${ballots} #1 earns ${config.maxPicks} points, down to 1 for #${config.maxPicks}.`}</p>
      </section>
      {results?.plays.map((p, i) => <PlayRow key={p.id} play={p} result={{ ...p, place: i + 1 }} />)}
      {results?.plays.length === 0 && <p className="note">No ballots with {config.minPicks} or more picks yet.</p>}
    </main>
  );
}
