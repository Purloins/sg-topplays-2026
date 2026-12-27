import NextAuth from "next-auth";
import Osu from "next-auth/providers/osu";

declare module "next-auth" {
  interface Session { osuId: number; country: string | null; restricted: boolean }
}

export const { handlers, auth } = NextAuth({
  providers: [Osu],
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, profile }) {
      if (profile) {
        token.osuId = Number(profile.id);
        token.country = (profile.country_code as string) ?? null;
        token.restricted = Boolean(profile.is_restricted);
      }
      return token;
    },
    session({ session, token }) {
      session.osuId = token.osuId as number;
      session.country = token.country as string | null;
      session.restricted = token.restricted as boolean;
      return session;
    },
  },
});
