/** football-data.org: fixtures and results for the big leagues. Free key; only the last few seasons. */
import type { MatchStatus } from '../../src/model/types.ts';
import { download } from '../http.ts';
import type { OfficialRow, Source } from './index.ts';

interface ApiMatch {
  utcDate: string;
  status: string;
  matchday: number;
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
  score: { fullTime: { home: number | null; away: number | null } };
}

interface ApiRow {
  team: { id: number };
  won: number;
  draw: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
}

const STATUS: Record<string, MatchStatus> = {
  FINISHED: 'played',
  AWARDED: 'awarded',
  POSTPONED: 'postponed',
  CANCELLED: 'cancelled',
};

const LIVE = ['IN_PLAY', 'PAUSED'];

async function get<T>(path: string): Promise<T> {
  const key = process.env.API_KEY;
  if (!key) throw new Error('API_KEY is missing from .env (get one at football-data.org/client/register)');
  const body = await download(`https://api.football-data.org/v4/competitions/${path}`, {
    headers: { 'X-Auth-Token': key },
    gap: 6500, // the free plan allows 10 requests a minute
  });
  return JSON.parse(body) as T;
}

export const footballData: Source = async (code, season) => {
  const { matches } = await get<{ matches: ApiMatch[] }>(`${code}/matches?season=${season}`);
  const { standings } = await get<{ standings: { type: string; table: ApiRow[] }[] }>(`${code}/standings?season=${season}`);

  // The table already counts games in progress, so it can only be compared when there are none.
  const total = matches.some((m) => LIVE.includes(m.status)) ? undefined : standings.find((s) => s.type === 'TOTAL');
  const table = new Map(
    total?.table.map((r): [string, OfficialRow] => [
      String(r.team.id),
      [r.won, r.draw, r.lost, r.goalsFor, r.goalsAgainst],
    ]),
  );

  return {
    table,
    tableSkipsAwarded: true,
    matches: matches.map((m) => {
      // Anything in progress or suspended has no final score yet, so it is still "scheduled".
      const status = STATUS[m.status] ?? 'scheduled';
      const { home, away } = m.score.fullTime;
      const final = status === 'played' || status === 'awarded';
      return {
        round: m.matchday,
        date: m.utcDate.slice(0, 10),
        home: String(m.homeTeam.id),
        away: String(m.awayTeam.id),
        homeName: m.homeTeam.name,
        awayName: m.awayTeam.name,
        status,
        score: final && home !== null && away !== null ? [home, away] : null,
      };
    }),
  };
};
