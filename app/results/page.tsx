import { PlayRow } from "@/components/PlayRow";
import { auth } from "@/lib/auth";
import { config, formatDay, votingOpen } from "@/lib/config.mjs";
import { getResults } from "@/lib/db";

export default async function Results() {
  const session = await auth();
  const open = votingOpen();
  const admin = session?.osuId != null && config.adminOsuIds.includes(session.osuId);
  const plays = !open || admin ? await getResults() : null;
  return (
    <main className="wrap">
      <section className="intro">
        <h1>Results</h1>
        <p>{!plays ? `Results appear here after voting ends on ${formatDay(config.votingEndsAt)}.`
          : open ? "Voting is still open. Only admins can see this page's counts."
          : `The plays with the most votes in ${config.year}.`}</p>
      </section>
      {plays?.map((p) => <PlayRow key={p.id} play={p} count={p.count} />)}
      {plays?.length === 0 && <p className="note">Nobody has voted yet.</p>}
    </main>
  );
}
