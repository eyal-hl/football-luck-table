/** The stored data itself: every season passes the checks, and well-known facts still hold. */
import { describe, expect, it } from 'vitest';
import { buildCalendar } from '../../src/luck/form.ts';
import { today } from '../args.ts';
import { checkSeason } from '../checks.ts';
import { readLeagues, readSeason, readTeams, storedSeasons } from '../store.ts';

const teams = readTeams();

describe.each(readLeagues())('$name', (league) => {
  it.each(storedSeasons(league.id))('%i passes every check', (season) => {
    expect(checkSeason(league, readSeason(league.id, season)!, teams, today).errors).toEqual([]);
  });
});

it('only groups teams we know', () => {
  const grouped = readLeagues().flatMap((l) => l.groups ?? []).flatMap((g) => g.teams);
  expect(grouped.filter((id) => !teams[id])).toEqual([]);
});

it('gives each alias to one team only', () => {
  const all = Object.values(teams).flatMap((t) => Object.entries(t.aliases).flatMap(([s, names]) => names!.map((n) => `${s}:${n}`)));
  expect(all).toHaveLength(new Set(all).size);
});

// Points won on the pitch, before any deductions.
it.each([
  ['premier-league', 2015, 'leicester', 81],
  ['premier-league', 2017, 'manchester-city', 100],
  ['la-liga', 2014, 'barcelona', 94],
  ['serie-a', 2022, 'napoli', 90],
  ['bundesliga', 2023, 'leverkusen', 90],
  ['ligue-1', 2016, 'bastia', 34],
  ['ligue-1', 2020, 'lille', 83],
  ['ligat-haal', 2017, 'hapoel-beer-sheva', 80],
  ['ligat-haal', 2024, 'maccabi-tel-aviv', 80],
])('%s %i: %s won %i points', (league, season, team, points) => {
  const games = buildCalendar(readSeason(league, season)!.matches).get(team)!;
  expect(games.reduce((sum, g) => sum + g.points, 0)).toBe(points);
});
