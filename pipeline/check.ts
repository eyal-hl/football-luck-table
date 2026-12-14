/** npm run check: run every check on what is stored, without the network, and say what is missing. */
import { currentSeason, readArgs, seasonName, today } from './args.ts';
import { checkSeason } from './checks.ts';
import { readSeason, readTeams, storedSeasons } from './store.ts';

const teams = readTeams();
const args = readArgs();
let bad = 0;

for (const league of args.leagues) {
  const stored = storedSeasons(league.id);
  const first = Math.min(...league.sources.map((s) => s.from));
  const missing: number[] = [];
  for (let y = first; y <= currentSeason; y++) if (!stored.includes(y)) missing.push(y);

  console.log(`${league.name}: ${stored.length} seasons${missing.length ? `, missing ${missing.map(seasonName).join(', ')}` : ''}`);
  for (const season of stored) {
    if (args.season && season !== args.season) continue;
    const { errors, warnings } = checkSeason(league, readSeason(league.id, season)!, teams, today);
    bad += errors.length ? 1 : 0;
    for (const e of errors) console.log(`  ${seasonName(season)}  problem: ${e}`);
    for (const w of warnings) console.log(`  ${seasonName(season)}  note: ${w}`);
  }
}
console.log(bad ? `\n${bad} seasons have problems.` : '\nAll stored seasons pass.');
process.exitCode = bad ? 1 : 0;
