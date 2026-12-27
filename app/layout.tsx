import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { config, votingOpen } from "@/lib/config.mjs";
import { getBallot } from "@/lib/db";
import { LinkPending } from "@/components/Loader";
import { LogIn, LogOut, VoteProvider } from "@/components/Vote";

export const metadata: Metadata = {
  title: `Singapore osu! play of the year ${config.year}`,
  description: `Browse the top osu! plays set by Singapore players in ${config.year} and rank your top 10.`,
};
export const viewport: Viewport = { themeColor: "#d81e2c" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const picks = session?.osuId ? await getBallot(session.osuId) : [];
  return (
    <html lang="en">
      <body>
        <VoteProvider loggedIn={Boolean(session?.osuId)} initial={picks} open={votingOpen()}>
          <header className="top"><div className="wrap">
            <nav aria-label="Main">
              <Link href="/">Plays<LinkPending /></Link>
              <Link href="/results">Results<LinkPending /></Link>
            </nav>
            {session?.user ? (
              <div className="me">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {session.user.image && <img src={session.user.image} alt="" width={28} height={28} />}
                <span>{session.user.name}</span>
                <LogOut />
              </div>
            ) : <LogIn />}
          </div></header>
          {children}
        </VoteProvider>
      </body>
    </html>
  );
}
