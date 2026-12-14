/**
 * npm run update                                  the current season, and any stored season still unfinished
 * npm run update -- --league ligat-haal           one league
 * npm run update -- --season 2023                 one season (2023 means 2023-24)
 * npm run update -- --all                         every season since the league's first source
 *
 * A season is only written after it passes every check. A refused season leaves the old file as it was.
 */
import { existsSync } from 'node:fs';
import type { League, Match, SeasonFile } from '../src/model/types.ts';
import { currentSeason, readArgs, seasonName, today } from './args.ts';
import { checkSeason, checkTable } from './checks.ts';
import { SOURCES } from './sources/index.ts';
import { readCorrections, readSeason, readTeams, sameMatches, storedSeasons, writeSeason } from './store.ts';

if (existsSync('.env')) process.loadEnvFile('.env');

const teams = readTeams();
const corrections = readCorrections();
const args = readArgs();
let refused = 0;

/** A source's own name or id for a team -> our team id. */
function aliasesFor(source: string): Map<string, string> {
  return new Map(Object.entries(teams).flatMap(([id, t]) => (t.aliases[source] ?? []).map((a) => [a, id] as const)));
}

function seasonsToUpdate(league: League): number[] {
  if (args.season) return [args.season];
  const first = Math.min(...league.sources.map((s) => s.from));
  if (args.all) return Array.from({ length: currentSeason - first + 1 }, (_, i) => first + i);
  const unfinished = storedSeasons(league.id).filter((y) =>
    readSeason(league.id, y)?.matches.some((m) => m.status === 'scheduled' || m.status === 'postponed'),
  );
  return [...new Set([...unfinished, currentSeason])];
}

async function update(league: League, season: number): Promise<{ errors: string[]; warnings: string[]; done: string }> {
  const rule = league.sources.findLast((s) => s.from <= season);
  if (!rule) return { errors: [`no source covers ${seasonName(season)}`], warnings: [], done: '' };

  const fetched = await SOURCES[rule.source](rule.code, season, season < currentSeason);
  if (!fetched.matches.length) {
    return { errors: [], warnings: [`${rule.source} has no fixtures for this season yet`], done: 'nothing to do' };
  }

  const aliases = aliasesFor(rule.source);
  const unknown = new Map<string, string>();
  const idOf = (alias: string, name: string) => {
    const id = aliases.get(alias);
    if (!id) unknown.set(alias, name);
    return id ?? alias;
  };
  const fixes = corrections.filter((c) => c.league === league.id && c.season === season);
  const matches = fetched.matches.map((m): Match => {
    const home = idOf(m.home, m.homeName);
    const away = idOf(m.away, m.awayName);
    const fix = fixes.find((c) => c.home === home && c.away === away && c.round === m.round);
    return { round: m.round, date: m.date, home, away, status: m.status, score: m.score, ...fix?.set };
  });
  if (unknown.size) {
    return {
      errors: [...unknown].map(
        ([alias, name]) => `unknown team "${name}": add "${alias}" to its "${rule.source}" aliases in data/teams.json`,
      ),
      warnings: [],
      done: '',
    };
  }

  const previous = readSeason(league.id, season);
  const file: SeasonFile = { league: league.id, season, source: rule.source, updated: today, matches };
  const { errors, warnings } = checkSeason(league, file, teams, today, previous);
  if (fetched.table) {
    const table = new Map([...fetched.table].map(([alias, row]) => [idOf(alias, alias), row]));
    const counted = fetched.tableSkipsAwarded ? matches.filter((m) => m.status !== 'awarded') : matches;
    errors.push(...checkTable(counted, table));
  }
  if (errors.length) return { errors, warnings, done: '' };

  const results = matches.filter((m) => m.score).length;
  const count = `${results} results, ${matches.filter((m) => m.status === 'scheduled').length} to play`;
  if (previous && previous.source === file.source && sameMatches(previous.matches, matches)) {
    return { errors, warnings, done: `no changes (${count})` };
  }
  writeSeason(file);
  return { errors, warnings, done: `saved (${count})` };
}

for (const league of args.leagues) {
  for (const season of seasonsToUpdate(league)) {
    const name = `${league.name} ${seasonName(season)}`;
    const result = await update(league, season).catch((e: Error) => ({ errors: [e.message], warnings: [], done: '' }));
    if (result.errors.length) refused++;
    console.log(`${result.errors.length ? 'REFUSED' : 'ok     '}  ${name}  ${result.done}`);
    for (const e of result.errors) console.log(`         problem: ${e}`);
    for (const w of result.warnings) console.log(`         note: ${w}`);
  }
}

if (refused) {
  console.log(`\n${refused} season${refused > 1 ? 's' : ''} refused. Their old data is unchanged.`);
  process.exitCode = 1;
}
