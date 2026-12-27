import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayRow } from "@/components/PlayRow";
import { LinkPending } from "@/components/Loader";
import { BallotPanel } from "@/components/Vote";
import { getPlay } from "@/lib/db";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPlay((await params).id);
  if (!p) return {};
  const title = `${p.username} on ${p.title}`;
  const description = `${Math.round(p.pp)}pp, heat ${p.heat}°. Vote for Singapore's play of the year.`;
  const images = [`https://assets.ppy.sh/beatmaps/${p.set_id}/covers/cover.jpg`];
  return { title, description, openGraph: { title, description, images } };
}

export default async function PlayPage({ params }: Props) {
  const play = await getPlay((await params).id);
  if (!play) notFound();
  return (
    <main className="wrap split">
      <div>
        <PlayRow play={play} />
        <p className="note"><Link href="/">See all plays<LinkPending /></Link></p>
      </div>
      <BallotPanel />
    </main>
  );
}
