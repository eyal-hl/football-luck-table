/** TheSportsDB: the current Israeli seasons. Free shared key; gives one round per request. */
import type { MatchStatus } from '../../src/model/types.ts';
import { download } from '../http.ts';
import type { OfficialRow, Source, SourceMatch } from './index.ts';

interface ApiEvent {
  intRound: string;
  dateEvent: string;
  dateEventLocal: string | null;
  idHomeTeam: string;
  idAwayTeam: string;
  strHomeTeam: string;
  strAwayTeam: string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  strStatus: string | null;
}

type ApiRow = Record<'idTeam' | 'intPlayed' | 'intWin' | 'intDraw' | 'intLoss' | 'intGoalsFor' | 'intGoalsAgainst', string>;

const STATUS: Record<string, MatchStatus> = {
  FT: 'played',
  'Match Finished': 'played',
  AWD: 'awarded',
  WO: 'awarded',
  PST: 'postponed',
  POST: 'postponed',
  CANC: 'cancelled',
  ABD: 'postponed',
};

const API = 'https://www.thesportsdb.com/api/v1/json/123';

export const thesportsdb: Source = async (code, season, finished) => {
  const matches: SourceMatch[] = [];
  let empty = 0;
  // Rounds that aren't drawn yet come back empty; two in a row means the end.
  for (let round = 1; empty < 2; round++) {
    const body = await download(`${API}/eventsround.php?id=${code}&r=${round}&s=${season}-${season + 1}`, {
      cache: finished,
      gap: 3000, // the free key allows 30 requests a minute
    });
    const events = (JSON.parse(body) as { events: ApiEvent[] | null }).events ?? [];
    empty = events.length ? 0 : empty + 1;
    for (const e of events) {
      const status = STATUS[e.strStatus ?? ''] ?? 'scheduled';
      const final = status === 'played' || status === 'awarded';
      matches.push({
        round: Number(e.intRound),
        date: e.dateEventLocal || e.dateEvent,
        home: e.idHomeTeam,
        away: e.idAwayTeam,
        homeName: e.strHomeTeam,
        awayName: e.strAwayTeam,
        status,
        score:
          final && e.intHomeScore !== null && e.intAwayScore !== null
            ? [Number(e.intHomeScore), Number(e.intAwayScore)]
            : null,
      });
    }
  }

  const body = await download(`${API}/lookuptable.php?l=${code}&s=${season}-${season + 1}`, { gap: 3000 });
  const rows = (JSON.parse(body) as { table: ApiRow[] | null }).table ?? [];
  const gamesOf = (team: string) => matches.filter((m) => m.score && (m.home === team || m.away === team)).length;
  const table = new Map(
    rows
      // The free key gives the top five, sometimes a day behind the results. Compare only rows that are up to date.
      .filter((r) => Number(r.intPlayed) === gamesOf(r.idTeam))
      .map((r): [string, OfficialRow] => [
        r.idTeam,
        [Number(r.intWin), Number(r.intDraw), Number(r.intLoss), Number(r.intGoalsFor), Number(r.intGoalsAgainst)],
      ]),
  );
  return { matches, table };
};
