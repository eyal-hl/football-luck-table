/**
 * RSSSF archive pages: older Israeli seasons, as fixed-width text.
 * Copying is allowed with credit to the authors (shown on the site's About page).
 */
import type { MatchStatus } from '../../src/model/types.ts';
import { download } from '../http.ts';
import type { OfficialRow, Source, SourceMatch, SourceSeason } from './index.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ROUND = /^Round (\d+)\s*(\[.*\])?/;
const DAY = /^\[([A-Z][a-z]{2}) (\d+)\]/;
const MATCH = /^(\S.*?)\s{2,}(\d+-\d+|awd|n\/p)\s(\S.*?)(?:\s{2,}(.*))?$/;
const TABLE_ROW = /^\s*\d+\.(.+?)\s+\d+\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)-\s*(\d+)\s+-?\d+/;

export function parseRsssf(html: string, season: number): SourceSeason {
  const lines = html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').split(/\r?\n/);
  const matches: SourceMatch[] = [];
  const table = new Map<string, OfficialRow>();
  let round = 0;
  let date = '';

  const readDay = (text: string) => {
    const day = DAY.exec(text);
    if (!day) return;
    const month = MONTHS.indexOf(day[1]) + 1;
    // The page gives no year. Seasons run from August to at most July.
    date = `${month >= 8 ? season : season + 1}-${String(month).padStart(2, '0')}-${day[2].padStart(2, '0')}`;
  };

  for (const line of lines) {
    // The cup and the second division follow the league on the same page.
    if (round && /^(Gvia|State Cup|Liga Leumit|Toto|Second Level)/.test(line)) break;

    const heading = ROUND.exec(line);
    if (heading) {
      round = Number(heading[1]);
      date = '';
      if (heading[2]) readDay(heading[2]);
      continue;
    }
    if (DAY.test(line)) {
      readDay(line);
      continue;
    }
    const row = TABLE_ROW.exec(line);
    if (row) {
      // Tables repeat through the season; the last one is final.
      table.set(row[1].trim(), row.slice(2, 7).map(Number) as OfficialRow);
      continue;
    }
    const match = round ? MATCH.exec(line) : null;
    if (!match) continue;

    const [, home, result, away, note] = match;
    let status: MatchStatus = 'played';
    let score = result;
    if (result === 'n/p') status = 'cancelled';
    if (result === 'awd') {
      status = 'awarded';
      const awarded = /awarded (\d+-\d+)/.exec(note ?? '');
      if (!awarded) throw new Error(`No awarded score in: ${line}`);
      score = awarded[1];
    }
    matches.push({
      round,
      date,
      home,
      away,
      homeName: home,
      awayName: away,
      status,
      score: status === 'cancelled' ? null : (score.split('-').map(Number) as [number, number]),
    });
  }
  return { matches, table };
}

export const rsssf: Source = async (code, season) =>
  parseRsssf(
    await download(`https://www.rsssf.org/tables${code[0]}/${code}${season + 1}.html`, {
      cache: true,
      encoding: 'windows-1252',
    }),
    season,
  );
