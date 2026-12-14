/** Reading and writing `data/`, the single source of truth. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Correction, League, Match, SeasonFile, Team } from '../src/model/types.ts';

const DATA = new URL('../data/', import.meta.url);
const read = <T>(path: string) => JSON.parse(readFileSync(new URL(path, DATA), 'utf8')) as T;
const pathOf = (league: string, season: number) => `matches/${league}/${season}.json`;

export const readLeagues = () => read<League[]>('leagues.json');
export const readTeams = () => read<Record<string, Team>>('teams.json');

export const readCorrections = () => read<Correction[]>('corrections.json');

export function readSeason(league: string, season: number): SeasonFile | undefined {
  return existsSync(new URL(pathOf(league, season), DATA)) ? read<SeasonFile>(pathOf(league, season)) : undefined;
}

/** Seasons we have for a league, oldest first. */
export function storedSeasons(league: string): number[] {
  const folder = new URL(`matches/${league}/`, DATA);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((f) => /^\d{4}\.json$/.test(f))
    .map((f) => Number(f.slice(0, 4)))
    .sort();
}

const inOrder = (a: Match, b: Match) =>
  a.round - b.round || a.date.localeCompare(b.date) || a.home.localeCompare(b.home);

/** Write a season, one match per line so a git diff reads like a list of results. */
export function writeSeason({ matches, ...head }: SeasonFile): void {
  mkdirSync(new URL(`matches/${head.league}/`, DATA), { recursive: true });
  const top = Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  const rows = matches.toSorted(inOrder).map((m) => `    ${JSON.stringify(m)}`);
  writeFileSync(
    new URL(pathOf(head.league, head.season), DATA),
    `{\n${top.join('\n')}\n  "matches": [\n${rows.join(',\n')}\n  ]\n}\n`,
  );
}

export function sameMatches(a: Match[], b: Match[]): boolean {
  const key = (m: Match[]) => m.toSorted(inOrder).map((x) => [x.round, x.date, x.home, x.away, x.status, x.score, x.winner].join()).join(';');
  return key(a) === key(b);
}
