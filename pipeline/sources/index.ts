import type { Match } from '../../src/model/types.ts';
import { footballData } from './football-data.ts';
import { openfootball } from './openfootball.ts';
import { rsssf } from './rsssf.ts';
import { thesportsdb } from './thesportsdb.ts';

/** A match as a source gives it: home and away are the source's own names or ids. */
export interface SourceMatch extends Match {
  homeName: string;
  awayName: string;
}

/** Wins, draws, losses, goals for and against, as the source's own final table states them. */
export type OfficialRow = [won: number, drawn: number, lost: number, goalsFor: number, goalsAgainst: number];

export interface SourceSeason {
  matches: SourceMatch[];
  /** The source's own final table, when it has one, to check the matches against. */
  table?: Map<string, OfficialRow>;
  /** True when that table leaves out matches decided by the league. */
  tableSkipsAwarded?: boolean;
}

/** Fetch one season. `finished` seasons may be answered from the local download cache. */
export type Source = (code: string, season: number, finished: boolean) => Promise<SourceSeason>;

export const SOURCES: Record<string, Source> = {
  'football-data': footballData,
  openfootball,
  rsssf,
  thesportsdb,
};
