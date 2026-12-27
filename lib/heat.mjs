// Heat runs from 0 to 100. A play can get hot from an obscure map, unusual mods, or both.
// Run `npm run sync` after changing these numbers to rescore every play.

const KNOWN = 10_000_000; // mapset plays at which a map adds no heat
const OBSCURE = 30_000; // mapset plays at which a map adds full map heat
const MAP_MAX = 0.8; // most heat a map can give without help from mods

const MOD_HEAT = {
  FL: 0.75, BL: 0.75, TC: 0.7, EZ: 0.65, HT: 0.6, DC: 0.6,
  SO: 0.3, HR: 0.12, NF: 0.05, SD: 0.05, PF: 0.05,
  HD: 0, DT: 0, NC: 0, CL: 0, MU: 0,
};
const UNLISTED_MOD = 0.4;
const HR_WITH_SPEED = 0.15;
const CUSTOM_RATE = 0.15;
const DEFAULT_RATE = { DT: 1.5, NC: 1.5, HT: 0.75, DC: 0.75 };

/** @param {number} mapPlays */
export function mapHeat(mapPlays) {
  const plays = Math.max(1, mapPlays);
  const t = Math.log(KNOWN / plays) / Math.log(KNOWN / OBSCURE);
  return MAP_MAX * Math.min(1, Math.max(0, t));
}

/** @param {string[]} mods @param {number | null} [rate] */
export function modHeat(mods, rate = null) {
  const parts = mods.map((m) => MOD_HEAT[m] ?? UNLISTED_MOD);
  if (mods.includes("HR") && (mods.includes("DT") || mods.includes("NC"))) parts.push(HR_WITH_SPEED);
  const speed = mods.find((m) => m in DEFAULT_RATE);
  if (speed && rate && Math.abs(rate - DEFAULT_RATE[speed]) > 0.001) parts.push(CUSTOM_RATE);
  return 1 - parts.reduce((left, p) => left * (1 - p), 1);
}

/** @param {number} mapPlays @param {string[]} mods @param {number | null} [rate] */
export function heat(mapPlays, mods, rate = null) {
  return Math.round(100 * (1 - (1 - mapHeat(mapPlays)) * (1 - modHeat(mods, rate))));
}
