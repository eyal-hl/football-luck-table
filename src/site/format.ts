export const seasonName = (season: number) => `${season}-${String((season + 1) % 100).padStart(2, '0')}`;

/** The games being counted, to start a sentence with. */
export const periodName = ({ season, last }: { season: number; last?: number }) =>
  last ? `Over each team's last ${last} games of ${seasonName(season)}` : `In ${seasonName(season)}`;

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });

export const dayName = (date: string) => day.format(new Date(date));
export const fullDayName = (date: string) => fullDay.format(new Date(date));
export const monthName = (date: Date) => month.format(date);

/** Points per game, with as many decimals as say something: 2.4, 1.67, 3. */
export const averageName = (average: number) => String(Math.round(average * 100) / 100);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "from gameweek 3 to 8", or "in gameweek 3". */
export const gameweeksName = (from: number, to: number) => (from === to ? `in gameweek ${from}` : `from gameweek ${from} to ${to}`);
