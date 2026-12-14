import { describe, expect, it } from 'vitest';
import type { Match } from '../model/types.ts';
import { buildCalendar, formBefore } from './form.ts';
import { luckRun, luckTable, upcoming } from './luck.ts';

/** m(2, '08-20', 'a', 'b', [1, 0]); months before July fall in the next year. */
function m(round: number, day: string, home: string, away: string, score: Match['score'], status?: Match['status']): Match {
  const date = `${day < '07' ? 2026 : 2025}-${day}`;
  return { round, date, home, away, score, status: status ?? (score ? 'played' : 'scheduled') };
}

describe('formBefore', () => {
  const matches = [
    m(1, '08-01', 'a', 'b', [2, 0]),
    m(2, '08-08', 'c', 'a', [1, 1]),
    m(3, '08-15', 'a', 'd', [0, 1]),
    m(4, '08-22', 'a', 'e', [3, 0]),
  ];
  const form = (date: string, window = 5, least = 1) => formBefore(buildCalendar(matches), 'a', date, window, least);

  it('adds up points from both home and away games', () => {
    expect(form('2025-08-30')).toMatchObject({ points: 7, perGame: 7 / 4 });
  });

  it('uses only the last games in the window, latest first', () => {
    expect(form('2025-08-30', 2)?.games.map((g) => g.outcome)).toEqual(['W', 'L']);
  });

  it('never includes the day itself or anything later', () => {
    expect(form('2025-08-22')?.games).toHaveLength(3);
  });

  it('is unknown before enough games were played', () => {
    expect(form('2025-08-01')).toBeNull();
    expect(form('2025-08-10', 5, 3)).toBeNull();
    expect(form('2025-08-16', 5, 3)).not.toBeNull();
  });
});

describe('postponed games', () => {
  // Round 2 of "b" was moved from August to December.
  const matches = [
    m(1, '08-01', 'b', 'c', [0, 1]),
    m(2, '12-10', 'b', 'd', [5, 0]),
    m(3, '08-15', 'b', 'e', [0, 1]),
    m(4, '08-22', 'b', 'f', [0, 1]),
    m(5, '08-29', 'a', 'b', [1, 0]),
    m(6, '12-17', 'a', 'b', [1, 0]),
  ];

  it('count from the day they were really played, not from their round', () => {
    const [first, second] = luckTable(matches).rows.find((r) => r.team === 'a')!.meetings;
    expect(first.opponentForm).toMatchObject({ points: 0 });
    expect(second.opponentForm?.games[0].match.round).toBe(2);
    expect(second.opponentForm?.points).toBe(3);
  });

  it('do not shrink the window of the team that waits', () => {
    const calendar = buildCalendar([...matches.slice(0, 1), ...matches.slice(2), m(2, '08-08', 'b', 'd', null, 'postponed')]);
    expect(formBefore(calendar, 'b', '2025-08-30', 3, 3)?.games).toHaveLength(3);
  });

  it('are left out of the luck table until they are played', () => {
    const waiting = matches.map((x) => (x.round === 2 ? { ...x, status: 'postponed' as const, score: null } : x));
    expect(luckTable(waiting).rows.find((r) => r.team === 'b')?.meetings).toBeUndefined();
    expect(luckTable(waiting).rows.find((r) => r.team === 'a')?.meetings).toHaveLength(2);
  });
});

describe('cancelled and awarded games', () => {
  it('ignores cancelled games and counts awarded ones', () => {
    const calendar = buildCalendar([
      m(1, '08-01', 'a', 'b', null, 'cancelled'),
      m(2, '08-08', 'a', 'c', [3, 0], 'awarded'),
    ]);
    expect(formBefore(calendar, 'a', '2025-09-01', 5, 1)).toMatchObject({ points: 3, games: [{ opponent: 'c' }] });
  });

  it('gives the win to whoever the league gave it to, whatever the score', () => {
    const calendar = buildCalendar([{ ...m(1, '08-01', 'a', 'b', [0, 0], 'awarded'), winner: 'away' }]);
    expect(['a', 'b'].map((t) => calendar.get(t)![0].outcome)).toEqual(['L', 'W']);
  });
});

/**
 * "good" wins every warm-up game, "bad" loses every one; then x meets bad twice and y meets good twice.
 */
const warmUp = [1, 2, 3].flatMap((r) => [
  m(r, `08-0${r}`, 'good', `g${r}`, [1, 0]),
  m(r, `08-0${r}`, 'bad', `b${r}`, [0, 1]),
]);
const season = [
  ...warmUp,
  m(4, '08-10', 'x', 'bad', [2, 0]),
  m(4, '08-10', 'y', 'good', [0, 2]),
  m(5, '08-17', 'bad', 'x', [0, 0]),
  m(5, '08-17', 'good', 'y', [1, 0]),
];

describe('luckTable', () => {
  const { rows, average } = luckTable(season);

  it('puts the team that met opponents in bad form first', () => {
    expect(rows.map((r) => [r.team, r.rank])).toEqual([
      ['x', 1],
      ['y', 2],
    ]);
  });

  it('scores opponents in points out of 15, even after fewer than five games', () => {
    expect(rows[0].opponents).toBe(0);
    expect(rows[1].opponents).toBe(15);
  });

  it('measures luck against the league average', () => {
    expect(average).toBe(7.5);
    expect(rows.map((r) => r.luck)).toEqual([7.5, -7.5]);
  });

  it('counts the points the team itself won', () => {
    expect(rows.map((r) => r.points)).toEqual([4, 0]);
  });

  it('leaves out games that came too early in the season to judge', () => {
    expect(luckTable(warmUp)).toEqual({ rows: [], average: 0 });
    const early = luckTable([m(1, '07-30', 'x', 'q', [1, 0]), ...season]).rows.find((r) => r.team === 'x')!;
    expect(early.meetings).toHaveLength(3);
    expect(early.rated).toBe(2);
    expect(early.meetings[0].opponentPoints).toBeNull();
  });

  it('gives equal scores the same rank', () => {
    const tied = luckTable([...season, m(5, '08-17', 'z', 'bad2', [0, 0]), ...[1, 2, 3].map((r) => m(r, `08-0${r}`, 'bad2', `c${r}`, [0, 1]))]);
    expect(tied.rows.map((r) => r.rank)).toEqual([1, 1, 3]);
  });

  it('can look at only the latest games', () => {
    expect(luckTable(season, { last: 1 }).rows[0].meetings.map((x) => x.match.round)).toEqual([5]);
  });

  it('does not reward a team for having played more games', () => {
    const more = [...season, m(6, '08-24', 'y2', 'good', [0, 1])];
    const table = luckTable(more).rows;
    expect(table.find((r) => r.team === 'y')?.rank).toBe(table.find((r) => r.team === 'y2')?.rank);
  });
});

describe('luckRun', () => {
  it('adds luck up game by game', () => {
    const { rows, average } = luckTable(season);
    expect(luckRun(rows[0], average).map((s) => s.total)).toEqual([7.5, 15]);
  });
});

describe('upcoming', () => {
  const ahead = [
    ...season,
    m(6, '08-24', 'x', 'good', null),
    m(6, '08-24', 'y', 'bad', null),
    m(7, '08-31', 'y', 'good', null),
    m(2, '08-05', 'y', 'new', null, 'postponed'),
  ];

  it('ranks the easiest games ahead first, by form today', () => {
    const rows = upcoming(ahead, 1);
    const of = (t: string) => rows.find((r) => r.team === t)!;
    expect(of('y').rank).toBeLessThan(of('x').rank);
    // good has won all five of its games by now
    expect(of('x').opponents).toBe(15);
  });

  it('takes only the next games that have a date', () => {
    const rounds = upcoming(ahead, 5).find((r) => r.team === 'y')!.meetings.map((x) => x.match.round);
    expect(rounds).toEqual([6, 7]);
  });

  it('is empty once a season is over', () => {
    expect(upcoming(season, 5)).toEqual([]);
  });
});
