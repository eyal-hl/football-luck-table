/** Rules a season must pass before it is written to `data/`. Pure: no files, no network. */
import type { League, Match, SeasonFile, Team } from '../src/model/types.ts';
import { buildCalendar } from '../src/luck/form.ts';
import type { OfficialRow } from './sources/index.ts';

export interface Report {
  /** Anything here and the season is not accepted. */
  errors: string[];
  /** Worth knowing, but normal in real football (a postponed match without a new date). */
  warnings: string[];
}

const MAX_LISTED = 5;

/** "3 matches missing: a, b, c" without flooding the screen. */
function list(what: string, items: string[]): string {
  const more = items.length > MAX_LISTED ? `, and ${items.length - MAX_LISTED} more` : '';
  return `${items.length} ${what}: ${items.slice(0, MAX_LISTED).join(', ')}${more}`;
}

export function teamCount(league: League, season: number): number {
  return league.teams.findLast((t) => t.from <= season)?.count ?? 0;
}

const hasResult = (m: Match) => m.status === 'played' || m.status === 'awarded';

function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

export function checkSeason(
  league: League,
  file: SeasonFile,
  teams: Record<string, Team>,
  today: string,
  previous?: SeasonFile,
): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { matches, season } = file;
  const name = (id: string) => teams[id]?.name ?? id;
  const label = (m: Match) => `${name(m.home)} v ${name(m.away)} (round ${m.round})`;
  const add = (to: string[], what: string, found: string[]) => {
    if (found.length) to.push(list(what, found));
  };

  // Each match on its own
  add(errors, 'unknown teams', [...new Set(matches.flatMap((m) => [m.home, m.away]))].filter((id) => !teams[id]));
  add(errors, 'matches of a team against itself', matches.filter((m) => m.home === m.away).map(label));
  add(errors, 'matches without a round', matches.filter((m) => !Number.isInteger(m.round) || m.round < 1).map(label));
  add(
    errors,
    'matches dated outside the season',
    matches
      .filter((m) => {
        const valid = /^\d{4}-\d{2}-\d{2}$/.test(m.date) && !Number.isNaN(Date.parse(m.date));
        // Seasons start in August at the earliest. 2019-20 ended in August 2020.
        return !valid || m.date < `${season}-08-01` || m.date > `${season + 1}-08-31`;
      })
      .map((m) => `${label(m)} on ${m.date || 'no date'}`),
  );
  add(
    errors,
    'matches where the score and status disagree',
    matches.filter((m) => hasResult(m) !== (m.score !== null)).map(label),
  );
  add(
    errors,
    'impossible scores',
    matches.filter((m) => m.score?.some((g) => !Number.isInteger(g) || g < 0 || g > 15)).map(label),
  );
  add(errors, 'results in the future', matches.filter((m) => hasResult(m) && m.date > today).map(label));

  // The right teams, each meeting everyone home and away
  const ids = [...new Set(matches.flatMap((m) => [m.home, m.away]))].sort();
  const expected = teamCount(league, season);
  if (ids.length !== expected) errors.push(`${ids.length} teams, expected ${expected}`);

  const lastRound = 2 * (expected - 1);
  const regular = matches.filter((m) => m.round <= lastRound);
  const playoffs = matches.filter((m) => m.round > lastRound);

  const seen = new Map<string, number>();
  for (const m of regular) seen.set(`${m.home}|${m.away}`, (seen.get(`${m.home}|${m.away}`) ?? 0) + 1);
  add(
    errors,
    'duplicate matches',
    [...seen].filter(([, n]) => n > 1).map(([pair]) => pair.split('|').map(name).join(' v ')),
  );
  add(
    errors,
    'missing matches',
    ids.flatMap((h) => ids.filter((a) => a !== h && !seen.has(`${h}|${a}`)).map((a) => `${name(h)} v ${name(a)}`)),
  );

  const perRound = new Map<string, number>();
  const perDay = new Map<string, number>();
  for (const m of matches) {
    for (const t of [m.home, m.away]) {
      perRound.set(`${name(t)} in round ${m.round}`, (perRound.get(`${name(t)} in round ${m.round}`) ?? 0) + 1);
      if (hasResult(m)) perDay.set(`${name(t)} on ${m.date}`, (perDay.get(`${name(t)} on ${m.date}`) ?? 0) + 1);
    }
  }
  const twice = (counts: Map<string, number>) => [...counts].filter(([, n]) => n > 1).map(([k]) => k);
  add(errors, 'teams twice in one round', twice(perRound));
  add(errors, 'teams playing twice in one day', twice(perDay));

  // Playoffs, where the league has them
  const wanted = league.playoffMatches ?? 0;
  if (playoffs.length > wanted) errors.push(`${playoffs.length} playoff matches, expected ${wanted}`);
  if (playoffs.length < wanted) {
    const over = regular.every((m) => m.status !== 'scheduled' && m.status !== 'postponed');
    // Playoff pairings are only drawn once the regular rounds are over.
    const late = over && daysBetween(regular.map((m) => m.date).sort().at(-1) ?? today, today) > 30;
    (late ? errors : warnings).push(`${playoffs.length} of ${wanted} playoff matches known`);
  }

  // Unfinished business
  add(
    warnings,
    'matches past their date with no result',
    matches.filter((m) => m.status === 'scheduled' && daysBetween(m.date, today) > 2).map((m) => `${label(m)} on ${m.date}`),
  );
  add(warnings, 'postponed matches without a new date', matches.filter((m) => m.status === 'postponed').map(label));
  add(warnings, 'cancelled matches', matches.filter((m) => m.status === 'cancelled').map(label));

  // Never lose what we already had
  if (previous) {
    const now = matches.filter(hasResult).length;
    const before = previous.matches.filter(hasResult).length;
    if (now < before) errors.push(`only ${now} results, but we already have ${before}`);
  }

  return { errors, warnings };
}

/** Compare computed wins, draws, losses and goals with the source's own final table. */
export function checkTable(matches: Match[], official: Map<string, OfficialRow>): string[] {
  const computed = new Map<string, OfficialRow>();
  for (const [team, games] of buildCalendar(matches)) {
    const row: OfficialRow = [0, 0, 0, 0, 0];
    for (const { outcome, goals } of games) {
      if (!outcome || !goals) continue;
      row['WDL'.indexOf(outcome)]++;
      row[3] += goals[0];
      row[4] += goals[1];
    }
    computed.set(team, row);
  }
  return [...official].flatMap(([team, row]) => {
    const ours = computed.get(team);
    return ours?.join() === row.join() ? [] : [`${team}: table says ${row.join('-')}, matches give ${ours?.join('-') ?? 'nothing'}`];
  });
}
