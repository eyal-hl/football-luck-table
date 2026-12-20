/** The shapes stored in `data/`. Everything else (form, luck, views) is computed from these. */

export type MatchStatus =
  /** Finished on the pitch. */
  | 'played'
  /** The result was decided by the league, not (only) on the pitch. Counts like any other result. */
  | 'awarded'
  /** Still to be played. `date` is the planned date. */
  | 'scheduled'
  /** Called off, waiting for a new date. `date` is the original date. */
  | 'postponed'
  /** Will never be played or was declared void. Never counts. */
  | 'cancelled';

export interface Match {
  round: number;
  /** The day it was played or is planned for, YYYY-MM-DD. */
  date: string;
  home: string;
  away: string;
  status: MatchStatus;
  /** [home goals, away goals]; null unless played or awarded. */
  score: [number, number] | null;
  /** Only for awarded matches whose score doesn't say who was given the win. */
  winner?: 'home' | 'away';
}

/** One file: data/matches/<league>/<season>.json */
export interface SeasonFile {
  league: string;
  /** The year the season starts in: 2026 means 2026-27. */
  season: number;
  source: string;
  /** The day the matches last changed, YYYY-MM-DD. */
  updated: string;
  matches: Match[];
}

export interface Team {
  name: string;
  /** Three letters, for tight spaces. */
  code: string;
  /** What each source calls this team: a name or that source's numeric id. */
  aliases: Partial<Record<string, string[]>>;
}

export interface League {
  id: string;
  name: string;
  country: string;
  /** How many teams, from which season on. */
  teams: { from: number; count: number }[];
  /** Matches played after everyone has met everyone home and away, if the league has playoffs. */
  playoffMatches?: number;
  /** Well-known groups of teams, offered as a ready-made mini league. */
  groups?: { name: string; teams: string[] }[];
  /** Where results come from, from which season on (newest rule wins). */
  sources: { from: number; source: string; code: string }[];
}

/** One entry of data/corrections.json: a known mistake in a source, fixed on every update. */
export interface Correction {
  league: string;
  season: number;
  /** Round, home and away as the source has them, to find the match. */
  round: number;
  home: string;
  away: string;
  /** What to put in their place. */
  set: Partial<Match>;
  /** What is wrong and where the right answer comes from. */
  why: string;
}
