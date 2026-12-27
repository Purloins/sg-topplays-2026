# Singapore's play of the year

When you update from an earlier version, run `npm run db:setup` before deploying. It only adds what's missing.

Browse the top osu!standard plays Singapore players set this year, sort them by pp or heat, and rank a top 10 with an osu! login.

Next.js 16, Postgres (Neon) and NextAuth, made for Vercel. There is no Prisma: the tables are in `lib/schema.sql`.

## Put it online

1. **Database.** Create a Neon database and copy its connection string.
2. **osu! app.** Create one at https://osu.ppy.sh/home/account/edit#oauth with both callback URLs, one per line:
   - `http://localhost:3000/api/auth/callback/osu`
   - `https://YOUR-SITE.vercel.app/api/auth/callback/osu`
3. **Local settings.** Copy `.env.example` to `.env.local` and fill in all four values.
4. **Load the plays.**
   ```
   npm install
   npm run db:setup
   npm run seed      # optional: 31 sample plays, to look around straight away
   npm run dev       # http://localhost:3000
   npm run sync      # the full list, about 20 minutes for 500 players
   ```
5. **Deploy.** Push to GitHub, import the repo in Vercel, and add the same four variables there.
6. **Daily updates.** In the GitHub repo's Actions secrets, add `DATABASE_URL`, `AUTH_OSU_ID` and `AUTH_OSU_SECRET`. `.github/workflows/sync.yml` then syncs at about 03:17 Singapore time each day. You can also run it by hand from the Actions tab. The sync runs there because it takes longer than a Vercel function may.

## Rank images

The files in `public/grades` are osu!'s own, from osu!web. Its README asks anyone using its artwork to credit it and publish their project under the same licence (AGPL v3 or later). See `public/grades/NOTICE.txt`.

## Settings

`lib/config.mjs` holds the year, voting deadline, who can vote, who sees results early, and how many players to scan. Redeploy after changing it.

## Voting

Each voter ranks 3 to 10 plays, and changes save as they go. #1 earns 10 points, #2 earns 9, down to 1 for #10. Ballots with fewer than 3 picks aren't counted. Ties go to the play with more #1 picks, then more ballots, then higher pp. `minPicks` and `maxPicks` are in `lib/config.mjs`.

A vote cast before ranked ballots existed shows up as that person's #1, and counts once they pick at least 3.

## Heat

Heat runs from 0 to 100 and combines two parts, so either can make a play hot:

- **Map:** 0 at 10 million mapset plays, rising to 80 at 30,000 or fewer.
- **Mods:** FL counts 75, EZ 65, HT 60 and HR 12. HR with DT and custom speeds add more. HD, DT and NC count 0.

The numbers are at the top of `lib/heat.mjs`. Run `npm run sync` after changing them to rescore every play.

## Looking after the list

```
npm run add -- SCORE_ID            # add a play the sync missed
npm run hide -- play SCORE_ID      # take one play down
npm run hide -- player OSU_ID      # take a player's plays down
npm run hide -- player OSU_ID --undo
```

The sync reads each player's best 200 plays. A play outside that, which is common for low-pp FL plays, needs `npm run add`.
Hiding a player only covers plays already saved, so hide them again if a later sync adds more.
Plays stay on the list if the player later beats them.
