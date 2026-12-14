import { teamName } from '../site/data.ts';
import styles from './TeamPicker.module.css';

/** Choose the team a page is about. Sits in the coloured panel. */
export function TeamPicker({ teams, value, onChange }: { teams: string[]; value: string; onChange: (team: string) => void }) {
  const sorted = teams.toSorted((a, b) => teamName(a).localeCompare(teamName(b)));
  return (
    <label className={styles.picker}>
      Team
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {sorted.map((t) => (
          <option key={t} value={t}>
            {teamName(t)}
          </option>
        ))}
      </select>
    </label>
  );
}
