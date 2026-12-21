/** Where you are on the site, kept in the address so any view can be shared. */
import { DEFAULT_WINDOW, WINDOWS } from '../luck/luck.ts';
import { ORDERS } from '../luck/table.ts';
import type { Order } from '../luck/table.ts';

export const VIEWS = [
  { id: 'table', name: 'Luck table' },
  { id: 'next', name: 'Next games' },
  { id: 'points', name: 'Luck vs points' },
  { id: 'season', name: 'Over the season' },
  { id: 'history', name: 'Team history' },
  { id: 'form', name: 'Form table' },
  { id: 'mini', name: 'Mini league' },
] as const;

export type View = (typeof VIEWS)[number]['id'];

/** "Only the last this many games", beside the whole season. */
export const LASTS = [5, 10] as const;

export interface Place {
  league: string;
  season: number;
  view: View;
  team?: string;
  /** How many games form looks back on. */
  window: number;
  /** Only each team's last this many games; undefined is the whole season. */
  last?: number;
  /** First and last gameweek of the form table and mini league. Left out, the page picks. */
  from?: number;
  to?: number;
  /** The teams in the mini league. Left out, the page picks; empty means all were taken out. */
  teams?: string[];
  /** What those two tables are sorted by. */
  order: Order;
}

/** What there is to choose from: league ids with their seasons, newest first. */
export type Catalogue = { league: string; seasons: number[] }[];

/** Anything in the address that we don't have falls back to the nearest thing we do. */
export function readPlace(search: string, catalogue: Catalogue): Place {
  const params = new URLSearchParams(search);
  const { league, seasons } = catalogue.find((c) => c.league === params.get('league')) ?? catalogue[0];
  const season = Number(params.get('season'));
  const window = Number(params.get('form'));
  const last = Number(params.get('last'));
  const gameweek = (name: string) => (/^[1-9]\d?$/.test(params.get(name) ?? '') ? Number(params.get(name)) : undefined);
  return {
    league,
    season: seasons.includes(season) ? season : seasons[0],
    view: VIEWS.find((v) => v.id === params.get('view'))?.id ?? 'table',
    team: params.get('team') ?? undefined,
    window: WINDOWS.find((w) => w === window) ?? DEFAULT_WINDOW,
    last: LASTS.find((l) => l === last),
    from: gameweek('from'),
    to: gameweek('to'),
    teams: params.get('teams')?.split(',').filter(Boolean),
    order: ORDERS.find((o) => o === params.get('sort')) ?? 'total',
  };
}

export function placeSearch({ league, season, view, team, window, last, from, to, teams, order }: Place): string {
  const params = new URLSearchParams({ league, season: String(season) });
  if (view !== 'table') params.set('view', view);
  if (team) params.set('team', team);
  if (window !== DEFAULT_WINDOW) params.set('form', String(window));
  if (last) params.set('last', String(last));
  if (from) params.set('from', String(from));
  if (to) params.set('to', String(to));
  if (teams) params.set('teams', teams.join(','));
  if (order !== 'total') params.set('sort', order);
  return `?${params}`;
}

/** Teams belong to a league and gameweeks to a season, so changing those starts them afresh. */
export function move(place: Place, change: Partial<Place>): Place {
  const isOtherLeague = change.league !== undefined && change.league !== place.league;
  const isOtherSeason = change.season !== undefined && change.season !== place.season;
  return {
    ...place,
    ...(isOtherLeague && { team: undefined, teams: undefined }),
    ...((isOtherLeague || isOtherSeason) && { from: undefined, to: undefined }),
    ...change,
  };
}
