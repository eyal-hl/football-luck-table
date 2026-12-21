import { describe, expect, it } from 'vitest';
import type { Match } from '../model/types.ts';
import { pointsTable, reachedGameweek } from './table.ts';

function m(round: number, home: string, away: string, score: Match['score'], more: Partial<Match> = {}): Match {
  return { round, date: `2025-09-${String(round).padStart(2, '0')}`, home, away, score, status: score ? 'played' : 'scheduled', ...more };
}

const matches = [
  m(1, 'a', 'b', [2, 0]),
  m(1, 'c', 'd', [1, 1]),
  m(2, 'a', 'c', [0, 3]),
  m(2, 'b', 'd', [1, 0]),
  m(3, 'd', 'a', [2, 2]),
  m(3, 'c', 'b', null),
];
const short = (rows: ReturnType<typeof pointsTable>) => rows.map((r) => `${r.rank} ${r.team} ${r.won}-${r.drawn}-${r.lost} ${r.scored}:${r.conceded} ${r.points}`);

describe('pointsTable', () => {
  it('counts every finished game when nothing is picked', () => {
    expect(short(pointsTable(matches))).toEqual(['1 c 1-1-0 4:1 4', '2 a 1-1-1 4:5 4', '3 b 1-0-1 1:2 3', '4 d 0-2-1 3:4 2']);
  });

  it('counts only the gameweeks asked for, both ends included', () => {
    expect(short(pointsTable(matches, { from: 2, to: 2 }))).toEqual(['1 c 1-0-0 3:0 3', '2 b 1-0-0 1:0 3', '3 d 0-0-1 0:1 0', '4 a 0-0-1 0:3 0']);
  });

  it('keeps a postponed game in its own gameweek', () => {
    const moved = [...matches, m(2, 'b', 'c', [5, 0], { date: '2026-02-01' })];
    expect(pointsTable(moved, { from: 2, to: 2 })[0]).toMatchObject({ team: 'b', points: 6 });
  });

  it('counts only games between the picked teams', () => {
    expect(short(pointsTable(matches, { teams: ['a', 'b', 'c'] }))).toEqual(['1 c 1-0-0 3:0 3', '2 a 1-0-1 2:3 3', '3 b 0-0-1 0:2 0']);
  });

  it('lists a picked team that has not met the others, and shares ranks', () => {
    expect(short(pointsTable(matches, { teams: ['b', 'c'] }))).toEqual(['1 b 0-0-0 0:0 0', '1 c 0-0-0 0:0 0']);
  });

  it('can go by points per game when teams played different numbers of games', () => {
    // b and c have a game in hand. a: 7 from 4, c: 4 from 2.
    const uneven = [...matches, m(4, 'a', 'd', [1, 0])];
    expect(pointsTable(uneven)[0]).toMatchObject({ team: 'a', points: 7, average: 7 / 4 });
    expect(pointsTable(uneven, { order: 'average' }).map((r) => [r.rank, r.team, r.average])).toEqual([
      [1, 'c', 2],
      [2, 'a', 1.75],
      [3, 'b', 1.5],
      [4, 'd', 0.5],
    ]);
  });

  it('shares ranks between equal averages, and puts teams without games last', () => {
    const games = [m(1, 'a', 'b', [1, 0]), m(2, 'b', 'a', [0, 1]), m(1, 'c', 'd', [1, 0]), m(3, 'e', 'f', null)];
    expect(pointsTable(games, { order: 'average' }).map((r) => `${r.rank} ${r.team}`)).toEqual(['1 a', '1 c', '3 b', '3 d', '5 e', '5 f']);
  });

  it('judges opponents by all their games, not only those in the table', () => {
    const [row] = pointsTable([...matches, m(4, 'a', 'b', [1, 0]), m(5, 'a', 'b', [1, 0]), m(6, 'a', 'b', [1, 0])], { teams: ['a', 'b'], from: 6 });
    expect(row.meetings[0].opponentForm?.games).toHaveLength(4);
  });
});

describe('reachedGameweek', () => {
  it('is the last gameweek that is at least half finished', () => {
    expect(reachedGameweek(matches)).toBe(3);
    expect(reachedGameweek([...matches, m(4, 'a', 'b', null), m(4, 'c', 'd', null)])).toBe(3);
  });
  it('is not fooled by one game brought forward', () => {
    expect(reachedGameweek([...matches, m(30, 'a', 'b', [1, 0]), m(30, 'c', 'd', null), m(30, 'e', 'f', null)])).toBe(3);
  });
  it('is 0 before the season starts', () => {
    expect(reachedGameweek([m(1, 'a', 'b', null)])).toBe(0);
  });
});
