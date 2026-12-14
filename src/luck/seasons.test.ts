import { describe, expect, it } from 'vitest';
import type { Match, SeasonFile } from '../model/types.ts';
import { luckTable } from './luck.ts';
import { leagueHistory } from './seasons.ts';

/** Everyone meets everyone twice; the first team in the list wins every time. */
function season(year: number, teams: string[]): SeasonFile {
  const pairs = teams.flatMap((a, i) => teams.slice(i + 1).map((b) => [a, b]));
  const matches: Match[] = [...pairs, ...pairs].map(([home, away], i) => ({
    round: i + 1,
    date: `${year}-09-${String(i + 1).padStart(2, '0')}`,
    home,
    away,
    status: 'played',
    score: [1, 0],
  }));
  return { league: 'x', season: year, source: 'test', updated: '', matches };
}

describe('leagueHistory', () => {
  const files = [season(2020, ['a', 'b', 'c', 'd']), season(2021, ['b', 'a', 'c', 'e'])];
  const history = leagueHistory(files);
  const of = (team: string) => history.find((h) => h.team === team)!;

  it('leaves a gap for seasons a team was not in the league', () => {
    expect(of('d').seasons[0].luck).not.toBeNull();
    expect(of('d').seasons[1]).toEqual({ season: 2021, luck: null });
    expect(of('d').count).toBe(1);
  });

  it('uses the same luck as the luck table', () => {
    const row = luckTable(files[1].matches).rows.find((r) => r.team === 'a')!;
    expect(of('a').seasons[1].luck).toBe(row.luck);
    expect(of('a').average).toBeCloseTo((of('a').seasons[0].luck! + row.luck) / 2);
  });

  it('puts the luckiest first', () => {
    const averages = history.map((h) => h.average);
    expect(averages).toEqual(averages.toSorted((a, b) => b - a));
  });

  it('copes with a season that has no results yet', () => {
    expect(leagueHistory([{ ...files[0], matches: [] }])).toEqual([]);
  });
});
