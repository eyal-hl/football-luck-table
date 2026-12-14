/** npm run crests: fetch a small badge for every team in data/teams.json that has none yet. */
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { download } from './http.ts';
import { readTeams } from './store.ts';

const FOLDER = new URL('../data/crests/', import.meta.url);
const SPORTSDB = 'https://www.thesportsdb.com/api/v1/json/123';

interface ApiTeam {
  strTeam: string;
  strSport: string;
  strGender: string;
  strBadge: string | null;
}

/** Where to look for a badge, best guess first. */
async function badgeUrl(name: string, aliases: Partial<Record<string, string[]>>): Promise<string | undefined> {
  const footballDataId = aliases['football-data']?.[0];
  if (footballDataId) return `https://crests.football-data.org/${footballDataId}.png`;

  const ask = async (query: string) => {
    const body = await download(`${SPORTSDB}/${query}`, { gap: 3000, cache: true });
    return (JSON.parse(body) as { teams: ApiTeam[] | null }).teams ?? [];
  };
  const sportsDbId = aliases.thesportsdb?.[0];
  if (sportsDbId) {
    const badge = (await ask(`lookupteam.php?id=${sportsDbId}`))[0]?.strBadge;
    if (badge) return `${badge}/small`;
  }
  for (const query of [name, ...(aliases.openfootball ?? []), ...(aliases.rsssf ?? [])]) {
    const team = (await ask(`searchteams.php?t=${encodeURIComponent(query)}`)).find(
      (t) => t.strSport === 'Soccer' && t.strGender !== 'Female' && t.strBadge,
    );
    if (team) {
      console.log(`  ${name}: using the badge of "${team.strTeam}"`);
      return `${team.strBadge}/small`;
    }
  }
}

mkdirSync(FOLDER, { recursive: true });
const missing: string[] = [];
for (const [id, team] of Object.entries(readTeams())) {
  const file = new URL(`${id}.webp`, FOLDER);
  if (existsSync(file)) continue;
  try {
    const url = await badgeUrl(team.name, team.aliases);
    if (!url) throw new Error('not found');
    const response = await fetch(url);
    if (!response.ok) throw new Error(`answered ${response.status}`);
    await sharp(Buffer.from(await response.arrayBuffer()))
      .trim()
      .resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 85 })
      .toFile(fileURLToPath(file));
  } catch (e) {
    missing.push(`${team.name} (${(e as Error).message})`);
  }
}
console.log(missing.length ? `No badge for: ${missing.join(', ')}` : 'Every team has a badge.');
