/** A team's form on a given day: the points from its last few games before that day, by real date. */
import type { Match } from '../model/types.ts';

export type Outcome = 'W' | 'D' | 'L';

/** One game, seen from one team's side. */
export interface TeamMatch {
  match: Match;
  opponent: string;
  isHome: boolean;
  goals: [own: number, other: number] | null;
  outcome: Outcome | null;
  points: number;
}

export interface Form {
  /** Latest first. */
  games: TeamMatch[];
  points: number;
  /** Points per game. */
  perGame: number;
}

const POINTS: Record<Outcome, number> = { W: 3, D: 1, L: 0 };

function outcomeOf({ winner }: Match, [own, other]: [number, number], isHome: boolean): Outcome {
  if (winner) return (winner === 'home') === isHome ? 'W' : 'L';
  return own > other ? 'W' : own === other ? 'D' : 'L';
}

/** Every team's games in the order they are really played, postponed games in their new place. */
export type Calendar = Map<string, TeamMatch[]>;

export function buildCalendar(matches: Match[]): Calendar {
  const calendar: Calendar = new Map();
  const add = (team: string, match: Match, isHome: boolean) => {
    const goals: TeamMatch['goals'] = match.score && (isHome ? match.score : [match.score[1], match.score[0]]);
    const outcome = goals && outcomeOf(match, goals, isHome);
    const list = calendar.get(team) ?? [];
    calendar.set(team, list);
    list.push({
      match,
      opponent: isHome ? match.away : match.home,
      isHome,
      goals,
      outcome,
      points: outcome ? POINTS[outcome] : 0,
    });
  };
  for (const m of matches) {
    if (m.status === 'cancelled') continue;
    add(m.home, m, true);
    add(m.away, m, false);
  }
  for (const list of calendar.values()) {
    list.sort((a, b) => a.match.date.localeCompare(b.match.date) || a.match.round - b.match.round);
  }
  return calendar;
}

/**
 * Form from the last `window` finished games strictly before `date`.
 * Null when the team has played fewer than `least` games by then: too early to say.
 */
export function formBefore(calendar: Calendar, team: string, date: string, window: number, least: number): Form | null {
  const games = (calendar.get(team) ?? []).filter((g) => g.outcome && g.match.date < date).slice(-window).reverse();
  if (!games.length || games.length < least) return null;
  const points = games.reduce((sum, g) => sum + g.points, 0);
  return { games, points, perGame: points / games.length };
}
