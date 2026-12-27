import { Blocks } from "@/components/Blocks";
import { Feed } from "@/components/Feed";
import { BallotPanel } from "@/components/Vote";
import { config, formatDay, votingOpen } from "@/lib/config.mjs";
import { listPlays, readQuery } from "@/lib/db";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = Object.entries(await searchParams).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []));
  const query = { ...readQuery(new URLSearchParams(raw)), offset: 0 };
  return (
    <main>
      <section className="hero">
        <div className="wrap">
        <h1>Singapore&rsquo;s play of the year</h1>
        <p>
          {votingOpen()
            ? `So many shiok scores in ${config.year}, so rank your top ${config.maxPicks}. Pick at least ${config.minPicks}, and change them any time until ${formatDay(config.votingEndsAt)}.`
            : "Voting has ended. See the results page for the winners."}
        </p>
        <p>More chilli means a lesser-known map or stranger mods.</p>
        </div>
        <Blocks year={config.year} />
      </section>
      <div className="wrap split"><Feed first={await listPlays(query)} query={query} /><BallotPanel /></div>
    </main>
  );
}
