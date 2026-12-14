/** A team's luck across many seasons of one league. */
import type { SeasonFile } from '../model/types.ts';
import { DEFAULT_WINDOW, luckTable } from './luck.ts';

/** Fewer seasons than this say little about a team's luck over the years. */
export const LEAST_SEASONS = 3;

export interface SeasonLuck {
  season: number;
  /** Null when the team wasn't in the league, or it is too early in the season to say. */
  luck: number | null;
}

export interface TeamHistory {
  team: string;
  /** One per season of the league, in the order given. */
  seasons: SeasonLuck[];
  /** How many of them have a luck score. */
  count: number;
  /** Average luck over those. */
  average: number;
}

/** Every team that ever played in the league, luckiest on average first. */
export function leagueHistory(files: SeasonFile[], window = DEFAULT_WINDOW): TeamHistory[] {
  const tables = files.map(({ season, matches }) => ({
    season,
    luck: new Map(luckTable(matches, { window }).rows.map((r) => [r.team, r.luck])),
  }));
  const teams = new Set(tables.flatMap((t) => [...t.luck.keys()]));
  return [...teams]
    .map((team) => {
      const seasons = tables.map(({ season, luck }) => ({ season, luck: luck.get(team) ?? null }));
      const known = seasons.flatMap((s) => (s.luck === null ? [] : [s.luck]));
      return { team, seasons, count: known.length, average: known.reduce((a, b) => a + b, 0) / known.length };
    })
    .sort((a, b) => b.average - a.average || a.team.localeCompare(b.team));
}
