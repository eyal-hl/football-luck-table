import { describe, expect, it } from 'vitest';
import { placeSearch, readPlace } from './place.ts';

const catalogue = [
  { league: 'premier-league', seasons: [2026, 2025] },
  { league: 'ligat-haal', seasons: [2025, 2024] },
];

describe('place', () => {
  it('starts at the newest season of the first league', () => {
    expect(readPlace('', catalogue)).toEqual({ league: 'premier-league', season: 2026, view: 'table', team: undefined, window: 5, last: undefined });
  });
  it('never lands on a season or league we have no data for', () => {
    expect(readPlace('?league=ligat-haal&season=2026', catalogue)).toMatchObject({ league: 'ligat-haal', season: 2025 });
    expect(readPlace('?league=eredivisie&season=2025', catalogue)).toMatchObject({ league: 'premier-league', season: 2025 });
  });
  it('ignores settings it does not offer, such as those of the old site', () => {
    expect(readPlace('?gwStart=3&form=7&last=99&view=scatter', catalogue)).toMatchObject({ view: 'table', window: 5, last: undefined });
  });
  it('reads back what it writes', () => {
    const place = { league: 'ligat-haal', season: 2024, view: 'points' as const, team: 'ashdod', window: 10, last: 5 };
    expect(readPlace(placeSearch(place), catalogue)).toEqual(place);
  });
});
