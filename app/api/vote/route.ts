import { auth } from "@/lib/auth";
import { config, votingOpen } from "@/lib/config.mjs";
import { sql } from "@/lib/db";

const fail = (status: number, error: string) => Response.json({ error }, { status });

// Saves the whole ballot in ranked order. The first ID is #1.
export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.osuId) return fail(401, "Log in with osu! to vote.");
  if (!votingOpen()) return fail(403, "Voting has ended.");
  if (session.restricted) return fail(403, "Restricted osu! accounts can't vote.");
  if (config.sgVotersOnly && session.country !== config.country)
    return fail(403, "Only osu! accounts with a Singapore flag can vote.");

  const body = await req.json().catch(() => null);
  const ids: unknown = body?.picks;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string" && /^\d{1,20}$/.test(id)) || new Set(ids).size !== ids.length)
    return fail(400, "That ballot isn't valid. Reload the page.");
  if (ids.length > config.maxPicks) return fail(400, `You can pick up to ${config.maxPicks} plays.`);

  const { year } = config, voter = session.osuId;
  const saved = await sql().begin(async (tx) => {
    // One save at a time per voter, so two tabs can't mix their ballots.
    await tx`select pg_advisory_xact_lock(${year}, ${voter})`;
    const found = ids.length ? await tx`select id from plays where id = any(${ids as string[]}) and year = ${year} and not hidden` : [];
    if (found.length !== ids.length) return false;
    await tx`delete from picks where year = ${year} and voter_id = ${voter}`;
    await tx`delete from votes where year = ${year} and voter_id = ${voter}`;
    if (ids.length) await tx`insert into picks ${tx(ids.map((play_id, i) => ({
      year, voter_id: voter, position: i + 1, play_id: play_id as string,
      voter_name: session.user?.name ?? String(voter), country: session.country,
    })))}`;
    return true;
  });
  return saved ? Response.json({ ok: true }) : fail(404, "One of your picks is no longer on the list. Reload the page.");
}
