/** openfootball (public domain): older seasons of the big leagues. */
import { download } from '../http.ts';
import type { Source } from './index.ts';

interface JsonMatch {
  round: string;
  date: string;
  team1: string;
  team2: string;
  status?: string;
  /** Usually { ft: [2, 1] }; some goalless draws are written as a bare [0, 0]. */
  score?: { ft?: [number, number] } | [number, number];
}

/** The Premier League's July 2020 games are dated July 2019. No season here starts before August. */
function fixYear(date: string, season: number): string {
  return date < `${season}-08-01` ? `${season + 1}${date.slice(4)}` : date;
}

export const openfootball: Source = async (code, season, finished) => {
  const folder = `${season}-${String((season + 1) % 100).padStart(2, '0')}`;
  const url = `https://raw.githubusercontent.com/openfootball/football.json/master/${folder}/${code}.json`;
  const { matches } = JSON.parse(await download(url, { cache: finished, gap: 200 })) as { matches: JsonMatch[] };
  return {
    matches: matches.map((m) => {
      const score = (Array.isArray(m.score) ? m.score : m.score?.ft) ?? null;
      const cancelled = m.status === 'cancelled';
      return {
        round: Number(/\d+/.exec(m.round)?.[0]),
        date: fixYear(m.date, season),
        home: m.team1,
        away: m.team2,
        homeName: m.team1,
        awayName: m.team2,
        status: cancelled ? 'cancelled' : m.status === 'awarded' ? 'awarded' : score ? 'played' : 'scheduled',
        score: cancelled ? null : score,
      };
    }),
  };
};
