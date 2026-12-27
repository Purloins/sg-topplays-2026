import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { config, votingOpen } from "@/lib/config.mjs";
import { getVote } from "@/lib/db";
import { LogIn, LogOut, VoteProvider } from "@/components/Vote";

export const metadata: Metadata = {
  title: `Singapore osu! play of the year ${config.year}`,
  description: `Browse the top osu! plays set by Singapore players in ${config.year} and vote for your favourite.`,
};
export const viewport: Viewport = { themeColor: "#d81e2c" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const vote = session?.osuId ? await getVote(session.osuId) : null;
  return (
    <html lang="en">
      <body>
        <VoteProvider loggedIn={Boolean(session?.osuId)} initial={vote} open={votingOpen()}>
          <header className="top"><div className="wrap">
            <nav aria-label="Main">
              <Link href="/">Plays</Link>
              <Link href="/results">Results</Link>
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
