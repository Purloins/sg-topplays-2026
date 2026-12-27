// Event settings. Change these, then redeploy.
export const config = {
  year: 2026,
  country: "SG",

  // Voting stops at this moment. The server enforces it.
  votingEndsAt: "2027-01-10T23:59:59+08:00",

  // Each voter ranks this many plays. #1 earns maxPicks points and the last place earns 1.
  // The database allows at most 10.
  minPicks: 3,
  maxPicks: 10,

  // true = only osu! accounts with an SG flag can vote.
  sgVotersOnly: false,

  // These osu! user IDs can see results before voting ends.
  adminOsuIds: [19350047],

  // How many players from the SG ranking the sync reads.
  playersToScan: 500,
};

export const votingOpen = (now = Date.now()) => now < Date.parse(config.votingEndsAt);

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Singapore" });
export const formatDay = (d) => day.format(new Date(d));

// The year a play counts for, in Singapore time.
export const sgYear = (d) =>
  Number(new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: "Asia/Singapore" }).format(new Date(d)));
