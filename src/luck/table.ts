/** Points tables from part of a season: some of the gameweeks, some of the teams, or both. */
import type { Match } from '../model/types.ts';
import { buildCalendar } from './form.ts';
import type { Outcome } from './form.ts';
import { DEFAULT_WINDOW, meet } from './luck.ts';
import type { Meeting } from './luck.ts';

/** What puts a team first: all its points, or its points per game when some have played more than others. */
export const ORDERS = ['total', 'average'] as const;
export type Order = (typeof ORDERS)[number];

export interface TableRow {
  team: string;
  /** Shared by teams that are level on points, goal difference and goals scored, all per game when ordered that way. */
  rank: number;
  won: number;
  drawn: number;
  lost: number;
  scored: number;
  conceded: number;
  points: number;
  /** Points per game; 0 without games. */
  average: number;
  /** The games counted, oldest first. */
  meetings: Meeting[];
}

export interface TableOptions {
  /** First and last gameweek to count. Goes by the gameweek a game belongs to, also when it was postponed. */
  from?: number;
  to?: number;
  /** Only games between these teams. Leave out for everyone. */
  teams?: string[];
  window?: number;
  order?: Order;
}

/** Won on the pitch: points a league took away later are not in our data. */
export function pointsTable(
  matches: Match[],
  { from = 1, to = Infinity, teams, window = DEFAULT_WINDOW, order = 'total' }: TableOptions = {},
): TableRow[] {
  const calendar = buildCalendar(matches);
  const counts = (team: string) => !teams || teams.includes(team);
  const rows = [...calendar.keys()].filter(counts).map((team) => {
    const meetings = calendar
      .get(team)!
      .filter((g) => g.outcome && g.match.round >= from && g.match.round <= to && counts(g.opponent))
      .map((g) => meet(calendar, g, window));
    const times = (outcome: Outcome) => meetings.filter((m) => m.outcome === outcome).length;
    const goals = (side: 0 | 1) => meetings.reduce((sum, m) => sum + m.goals![side], 0);
    const points = meetings.reduce((sum, m) => sum + m.points, 0);
    return {
      team,
      won: times('W'),
      drawn: times('D'),
      lost: times('L'),
      scored: goals(0),
      conceded: goals(1),
      points,
      average: meetings.length ? points / meetings.length : 0,
      meetings,
    };
  });
  type Row = (typeof rows)[number];
  // Rounded, so that the same average from different divisions counts as level.
  const share = (value: number, { meetings }: Row) =>
    order === 'total' ? value : Math.round((value / Math.max(1, meetings.length)) * 1e6);
  const ahead = (a: Row, b: Row) =>
    // A team without games has no average, so it goes below every team that has one.
    (order === 'average' ? Number(b.meetings.length > 0) - Number(a.meetings.length > 0) : 0) ||
    share(b.points, b) - share(a.points, a) ||
    share(b.scored - b.conceded, b) - share(a.scored - a.conceded, a) ||
    share(b.scored, b) - share(a.scored, a);
  rows.sort((a, b) => ahead(a, b) || a.team.localeCompare(b.team));
  return rows.map((row) => ({ ...row, rank: rows.findIndex((r) => ahead(r, row) === 0) + 1 }));
}

/**
 * The gameweek a season has reached: the last with at least half its games finished. A single game
 * brought forward from spring doesn't count as having got there.
 */
export function reachedGameweek(matches: Match[]): number {
  const games = new Map<number, { all: number; finished: number }>();
  for (const { round, status, score } of matches) {
    if (status === 'cancelled') continue;
    const week = games.get(round) ?? { all: 0, finished: 0 };
    games.set(round, week);
    week.all++;
    if (score) week.finished++;
  }
  return Math.max(0, ...[...games].filter(([, w]) => w.finished * 2 >= w.all).map(([round]) => round));
}
