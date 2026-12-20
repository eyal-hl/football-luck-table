import { rowId } from '../site/data.ts';
import type { Go } from '../site/usePlace.ts';

/** Opens a team in the table and goes to it. */
export function showTeam(go: Go, team: string) {
  go({ team });
  requestAnimationFrame(() => document.getElementById(rowId(team))?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
