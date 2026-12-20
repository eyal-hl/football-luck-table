/**
 * Luck: how good was the form of the opponents a team met, at the moment it met them?
 *
 * All form is in "points out of window x 3": with a window of 5, 15 is five wins and 0 is five defeats.
 */
import type { Match } from '../model/types.ts';
import { buildCalendar, formBefore } from './form.ts';
import type { Calendar, Form, TeamMatch } from './form.ts';

export const WINDOWS = [3, 5, 10] as const;
export const DEFAULT_WINDOW = 5;

/**
 * At the start of a season there is too little form to judge. An opponent needs this many games
 * behind it this season before a match against it counts.
 */
export const LEAST_GAMES = 3;

export interface Meeting extends TeamMatch {
  /** The opponent's form on the day; null when it is too early in the season to say. */
  opponentForm: Form | null;
  /** The same, as points out of window x 3. */
  opponentPoints: number | null;
}

export interface LuckRow {
  team: string;
  /** Shared by teams with the same score. 1 is the luckiest. */
  rank: number;
  /** Average opponent form, out of window x 3. Lower is luckier. */
  opponents: number;
  /** How much easier than the league average that was. Above 0 is lucky. */
  luck: number;
  /** Finished games in the period, oldest first, rated or not. */
  meetings: Meeting[];
  /** How many of them could be rated. */
  rated: number;
  /** Points won in the period. */
  points: number;
}

export interface LuckTable {
  rows: LuckRow[];
  /** Average opponent form over all rated games: what "normal" is. */
  average: number;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const isRated = (m: Meeting): m is Meeting & { opponentPoints: number } => m.opponentPoints !== null;

/** Adds the opponent's form to a game: as it was on the day, or as of another date. */
export function meet(calendar: Calendar, game: TeamMatch, window: number, asOf = game.match.date): Meeting {
  const opponentForm = formBefore(calendar, game.opponent, asOf, window, Math.min(LEAST_GAMES, window));
  return { ...game, opponentForm, opponentPoints: opponentForm && opponentForm.perGame * window };
}

/** Rows sorted by `value`, low first; equal values share a rank (1, 2, 2, 4). */
function ranked<T extends { team: string }>(rows: T[], value: (row: T) => number): (T & { rank: number })[] {
  const key = (row: T) => Math.round(value(row) * 1e6);
  const sorted = rows.toSorted((a, b) => key(a) - key(b) || a.team.localeCompare(b.team));
  return sorted.map((row) => ({ ...row, rank: sorted.findIndex((r) => key(r) === key(row)) + 1 }));
}

export interface LuckOptions {
  window?: number;
  /** Only each team's last this many finished games. Leave out for the whole season. */
  last?: number;
}

export function luckTable(matches: Match[], { window = DEFAULT_WINDOW, last }: LuckOptions = {}): LuckTable {
  const calendar = buildCalendar(matches);
  const teams = [...calendar].flatMap(([team, games]) => {
    const finished = games.filter((g) => g.outcome);
    const meetings = (last ? finished.slice(-last) : finished).map((g) => meet(calendar, g, window));
    const rated = meetings.filter(isRated);
    if (!rated.length) return [];
    return [
      {
        team,
        meetings,
        rated: rated.length,
        opponents: mean(rated.map((m) => m.opponentPoints)),
        points: meetings.reduce((sum, m) => sum + m.points, 0),
      },
    ];
  });
  if (!teams.length) return { rows: [], average: 0 };
  // Every team counts once, so one with games in hand doesn't pull the average.
  const average = mean(teams.map((t) => t.opponents));
  return { rows: ranked(teams.map((t) => ({ ...t, luck: average - t.opponents })), (t) => t.opponents), average };
}

export interface LuckStep {
  meeting: Meeting;
  /** Luck added up so far: climbs when the opponent was in worse form than usual for the league. */
  total: number;
}

/** How a team's luck added up, game by game. */
export function luckRun(row: LuckRow, average: number): LuckStep[] {
  let total = 0;
  return row.meetings.filter(isRated).map((meeting) => {
    total += average - meeting.opponentPoints;
    return { meeting, total };
  });
}

export interface UpcomingRow {
  team: string;
  /** 1 has the easiest games ahead. */
  rank: number;
  /** The next games, soonest first. */
  meetings: Meeting[];
  /** Average form of those opponents right now. */
  opponents: number;
}

/** Each team's next `count` games, judged by the opponents' form as it is now. */
export function upcoming(matches: Match[], count: number, window = DEFAULT_WINDOW): UpcomingRow[] {
  const calendar = buildCalendar(matches);
  const rows = [...calendar].flatMap(([team, games]) => {
    const next = games.filter((g) => g.match.status === 'scheduled').slice(0, count);
    const meetings = next.map((g) => meet(calendar, g, window, '9999'));
    const rated = meetings.filter(isRated);
    return rated.length ? [{ team, meetings, opponents: mean(rated.map((m) => m.opponentPoints)) }] : [];
  });
  return ranked(rows, (r) => r.opponents);
}
