/** Points tables from part of a season: some of the gameweeks, some of the teams, or both. */
import type { Match } from '../model/types.ts';
import { buildCalendar } from './form.ts';
import type { Outcome } from './form.ts';
import { DEFAULT_WINDOW, meet } from './luck.ts';
import type { Meeting } from './luck.ts';

export interface TableRow {
  team: string;
  /** Shared by teams that are level on points, goal difference and goals scored. */
  rank: number;
  won: number;
  drawn: number;
  lost: number;
  scored: number;
  conceded: number;
  points: number;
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
}

/** Won on the pitch: points a league took away later are not in our data. */
export function pointsTable(matches: Match[], { from = 1, to = Infinity, teams, window = DEFAULT_WINDOW }: TableOptions = {}): TableRow[] {
  const calendar = buildCalendar(matches);
  const counts = (team: string) => !teams || teams.includes(team);
  const rows = [...calendar.keys()].filter(counts).map((team) => {
    const meetings = calendar
      .get(team)!
      .filter((g) => g.outcome && g.match.round >= from && g.match.round <= to && counts(g.opponent))
      .map((g) => meet(calendar, g, window));
    const times = (outcome: Outcome) => meetings.filter((m) => m.outcome === outcome).length;
    const goals = (side: 0 | 1) => meetings.reduce((sum, m) => sum + m.goals![side], 0);
    return {
      team,
      won: times('W'),
      drawn: times('D'),
      lost: times('L'),
      scored: goals(0),
      conceded: goals(1),
      points: meetings.reduce((sum, m) => sum + m.points, 0),
      meetings,
    };
  });
  const ahead = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
    b.points - a.points || b.scored - b.conceded - (a.scored - a.conceded) || b.scored - a.scored;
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
