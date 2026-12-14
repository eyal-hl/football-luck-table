/** Turns the numbers into the words the pages use, so every page says the same thing. */
import { DEFAULT_WINDOW } from './luck.ts';

export type Side = 'lucky' | 'even' | 'unlucky';

/**
 * Points of opponent form away from the league average, out of 15. Over a full season about half
 * the teams stay under the first line and one in fifteen crosses the second.
 */
const LUCKY = 0.3;
const VERY_LUCKY = 0.9;

const scale = (luck: number, window: number) => (luck * DEFAULT_WINDOW) / window;

export function sideOf(luck: number, window: number): Side {
  const l = scale(luck, window);
  return l > LUCKY ? 'lucky' : l < -LUCKY ? 'unlucky' : 'even';
}

export function luckWord(luck: number, window: number): string {
  const side = sideOf(luck, window);
  if (side === 'even') return 'Average';
  const very = Math.abs(scale(luck, window)) > VERY_LUCKY;
  return side === 'lucky' ? (very ? 'Very lucky' : 'Lucky') : very ? 'Very unlucky' : 'Unlucky';
}

/** For the next few games. So few games swing much more than a season, so the lines are wider. */
export function runWord(easier: number, window: number): string {
  const e = scale(easier, window);
  if (Math.abs(e) <= 2 * LUCKY) return 'Average';
  const very = Math.abs(e) > 2 * VERY_LUCKY;
  return e > 0 ? (very ? 'Very easy' : 'Easy') : very ? 'Very hard' : 'Hard';
}

export type FormKind = 'bad' | 'okay' | 'great';

/** Up to 4 points from five games is bad form, 10 or more is great form. */
export function formKind(points: number, window: number): FormKind {
  const share = points / (window * 3);
  return share < 0.3 ? 'bad' : share >= 0.66 ? 'great' : 'okay';
}
