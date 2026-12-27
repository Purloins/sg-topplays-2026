import { auth } from "@/lib/auth";
import { config, votingOpen } from "@/lib/config.mjs";
import { getPlay, sql } from "@/lib/db";

const fail = (status: number, error: string) => Response.json({ error }, { status });

async function voter() {
  const session = await auth();
  if (!session?.osuId) return fail(401, "Log in with osu! to vote.");
  if (!votingOpen()) return fail(403, "Voting has ended.");
  if (session.restricted) return fail(403, "Restricted osu! accounts can't vote.");
  if (config.sgVotersOnly && session.country !== config.country)
    return fail(403, "Only osu! accounts with a Singapore flag can vote.");
  return session;
}

export async function POST(req: Request) {
  const v = await voter();
  if (v instanceof Response) return v;
  const body = await req.json().catch(() => null);
  const play = typeof body?.playId === "string" ? await getPlay(body.playId) : null;
  if (!play) return fail(404, "That play is no longer on the list. Reload the page.");
  await sql()`
    insert into votes (year, voter_id, voter_name, country, play_id)
    values (${config.year}, ${v.osuId}, ${v.user?.name ?? String(v.osuId)}, ${v.country}, ${play.id})
    on conflict (year, voter_id) do update
      set play_id = excluded.play_id, voter_name = excluded.voter_name, country = excluded.country, updated_at = now()`;
  return Response.json({ vote: play });
}

export async function DELETE() {
  const v = await voter();
  if (v instanceof Response) return v;
  await sql()`delete from votes where year = ${config.year} and voter_id = ${v.osuId}`;
  return Response.json({ vote: null });
}
