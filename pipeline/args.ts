import { parseArgs } from 'node:util';
import { readLeagues } from './store.ts';

/** Today in YYYY-MM-DD, and the season it falls in (seasons turn over in July). */
export const today = new Date().toISOString().slice(0, 10);
export const currentSeason = Number(today.slice(0, 4)) - (today.slice(5, 7) < '07' ? 1 : 0);

export function readArgs() {
  const { values } = parseArgs({
    options: { league: { type: 'string' }, season: { type: 'string' }, all: { type: 'boolean' } },
  });
  const leagues = readLeagues();
  const chosen = values.league ? leagues.filter((l) => l.id === values.league) : leagues;
  if (!chosen.length) {
    console.error(`No league "${values.league}". Known: ${leagues.map((l) => l.id).join(', ')}`);
    process.exit(2);
  }
  return { leagues: chosen, season: values.season ? Number(values.season) : undefined, all: values.all ?? false };
}

export const seasonName = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
