/**
 * The site's view of `data/`. The lists are made from the files that exist when the site is built,
 * so a league or season shows up by adding its file and never without one.
 */
import leagueList from '../../data/leagues.json';
import teamList from '../../data/teams.json';
import type { League, SeasonFile, Team } from '../model/types.ts';

const files = import.meta.glob<SeasonFile>('../../data/matches/*/*.json', { import: 'default' });
const crests = import.meta.glob<string>('../../data/crests/*.webp', { eager: true, query: '?url', import: 'default' });

const teams = teamList as Record<string, Team>;
const pathOf = (league: string, season: number) => `../../data/matches/${league}/${season}.json`;

/** Seasons we have for a league, newest first. */
export const seasonsOf = (league: string): number[] =>
  Object.keys(files)
    .filter((path) => path.startsWith(`../../data/matches/${league}/`))
    .map((path) => Number(path.slice(-9, -5)))
    .sort((a, b) => b - a);

export const leagues = (leagueList as League[]).filter((l) => seasonsOf(l.id).length > 0);

export const groupsOf = (league: string) => leagues.find((l) => l.id === league)?.groups ?? [];

export const teamName = (id: string): string => teams[id]?.name ?? id;
export const teamCode = (id: string): string => teams[id]?.code ?? id.slice(0, 3).toUpperCase();
export const crestOf = (id: string): string | undefined => crests[`../../data/crests/${id}.webp`];

/** The id of a team's row on the page, to scroll to it. */
export const rowId = (team: string) => `team-${team}`;

const loading = new Map<string, Promise<SeasonFile>>();

/** Fetched once. A failed fetch is forgotten, so trying again really tries again. */
export function loadSeason(league: string, season: number): Promise<SeasonFile> {
  const path = pathOf(league, season);
  let file = loading.get(path);
  if (!file) {
    file = files[path]();
    file.catch(() => loading.delete(path));
    loading.set(path, file);
  }
  return file;
}

const histories = new Map<string, Promise<SeasonFile[]>>();

/** Every season of a league, oldest first. */
export function loadLeague(league: string): Promise<SeasonFile[]> {
  let all = histories.get(league);
  if (!all) {
    all = Promise.all(seasonsOf(league).reverse().map((season) => loadSeason(league, season)));
    all.catch(() => histories.delete(league));
    histories.set(league, all);
  }
  return all;
}
