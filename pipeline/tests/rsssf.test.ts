import { expect, it } from 'vitest';
import { parseRsssf } from '../sources/rsssf.ts';

// A shortened page in the archive's own layout.
const page = `
 1.Maccabi Tel-Aviv             2   1  1  0   3- 1   4  [C]  Championship Playoff

Round 1
[Aug 24]
Maccabi Haifa               4-0 Ironi Tiberias              
[Feb 18]
Hapoel Be'er-Sheva          n/p Bnei-Sakhnin                
  [match not played due to home fans attacking away fans]

Round 2 [Sep 1]
Bnei-Sakhnin                awd Maccabi Haifa               [awarded 0-3; originally 1-1,
Maccabi Tel-Aviv            4-1 Maccabi Netanya              player (Omeonga)]

Final Table:

 1.Maccabi Tel-Aviv            36  24  8  4  86-36  80  [C]  Champions
 2.Hapoel Be'er-Sheva          35  24  7  4  75-28  78  [-1]

Gvia HaMedina (State Cup)
Round 1
[Jan 3]
Maccabi Haifa               1-0 Hapoel Haifa                
`;

const { matches, table } = parseRsssf(page, 2024);

it('reads results, with the year worked out from the season', () => {
  expect(matches[0]).toMatchObject({ round: 1, date: '2024-08-24', home: 'Maccabi Haifa', away: 'Ironi Tiberias', score: [4, 0] });
  expect(matches[1].date).toBe('2025-02-18');
});

it('reads awarded and unplayed matches, and the match beside a long note', () => {
  expect(matches[1]).toMatchObject({ status: 'cancelled', score: null });
  expect(matches[2]).toMatchObject({ status: 'awarded', score: [0, 3], date: '2024-09-01' });
  expect(matches[3]).toMatchObject({ status: 'played', score: [4, 1], away: 'Maccabi Netanya' });
});

it('stops before the cup', () => {
  expect(matches).toHaveLength(4);
});

it('keeps the last table on the page', () => {
  expect([...table!]).toEqual([
    ['Maccabi Tel-Aviv', [24, 8, 4, 86, 36]],
    ["Hapoel Be'er-Sheva", [24, 7, 4, 75, 28]],
  ]);
});
