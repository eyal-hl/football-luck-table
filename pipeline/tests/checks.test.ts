import { describe, expect, it } from 'vitest';
import type { League, Match, SeasonFile, Team } from '../../src/model/types.ts';
import { checkSeason, checkTable } from '../checks.ts';

const league: League = { id: 'test', name: 'Test', country: '', teams: [{ from: 2014, count: 4 }], sources: [] };
const teams: Record<string, Team> = Object.fromEntries(
  ['a', 'b', 'c', 'd'].map((id) => [id, { name: id.toUpperCase(), code: id, aliases: {} }]),
);

/** A complete season for four teams: everyone meets everyone home and away in six rounds. */
function season(): Match[] {
  const half = [
    [['a', 'b'], ['c', 'd']],
    [['a', 'c'], ['d', 'b']],
    [['a', 'd'], ['b', 'c']],
  ];
  return [...half, ...half.map((r) => r.map(([h, a]) => [a, h]))].flatMap((round, i) =>
    round.map(([home, away]): Match => ({
      round: i + 1,
      date: `2025-09-${String(1 + i * 7).padStart(2, '0')}`.replace('09-36', '10-06'),
      home,
      away,
      status: 'played',
      score: [1, 0],
    })),
  );
}

function check(matches: Match[], { today = '2026-07-01', previous, rules = league }: { today?: string; previous?: Match[]; rules?: League } = {}) {
  const file = (m: Match[]): SeasonFile => ({ league: 'test', season: 2025, source: '', updated: '', matches: m });
  return checkSeason(rules, file(matches), teams, today, previous && file(previous));
}

const change = (i: number, to: Partial<Match>) => season().map((m, j) => (i === j ? { ...m, ...to } : m));

describe('checkSeason', () => {
  it('accepts a complete season', () => {
    expect(check(season())).toEqual({ errors: [], warnings: [] });
  });

  it('names the matches that are missing', () => {
    expect(check(season().slice(1)).errors).toEqual(['1 missing matches: A v B']);
  });

  it('refuses a match that is there twice', () => {
    expect(check([...season(), season()[0]]).errors).toContain('1 duplicate matches: A v B');
  });

  it('refuses unknown teams', () => {
    expect(check(change(0, { home: 'x' })).errors).toContain('1 unknown teams: x');
  });

  it.each([
    ['a year off', { date: '2024-09-01' }, 'dated outside the season'],
    ['no date', { date: '' }, 'dated outside the season'],
    ['played without a score', { score: null }, 'score and status disagree'],
    ['scheduled with a score', { status: 'scheduled' as const }, 'score and status disagree'],
    ['an impossible score', { score: [1, 99] as [number, number] }, 'impossible scores'],
  ])('refuses %s', (_, to, problem) => {
    expect(check(change(0, to)).errors.join()).toContain(problem);
  });

  it('refuses a result from the future', () => {
    expect(check(season(), { today: '2025-09-02' }).errors.join()).toContain('results in the future');
  });

  it('refuses fewer results than we already have', () => {
    const fewer = change(11, { status: 'scheduled', score: null, date: '2026-05-01' });
    expect(check(fewer, { today: '2025-12-01', previous: season() }).errors).toEqual(['only 11 results, but we already have 12']);
  });

  it('only mentions postponed and overdue matches', () => {
    const { errors, warnings } = check(
      season().map((m, i) => (i === 10 ? { ...m, status: 'postponed', score: null } : i === 11 ? { ...m, status: 'scheduled', score: null } : m)),
    );
    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(2);
  });

  it('expects the playoffs only once the regular rounds are over', () => {
    const rules = { ...league, playoffMatches: 2 };
    expect(check(season(), { today: '2025-10-10', rules }).errors).toEqual([]);
    expect(check(season(), { today: '2026-01-10', rules }).errors).toEqual(['0 of 2 playoff matches known']);
  });
});

describe('checkTable', () => {
  const matches = season().slice(0, 1);

  it('agrees with a correct table', () => {
    expect(checkTable(matches, new Map([['a', [1, 0, 0, 1, 0]]]))).toEqual([]);
  });

  it('shows both sides when a score is wrong', () => {
    expect(checkTable(matches, new Map([['a', [0, 1, 0, 0, 0]]]))).toEqual(['a: table says 0-1-0-0-0, matches give 1-0-0-1-0']);
  });
});
