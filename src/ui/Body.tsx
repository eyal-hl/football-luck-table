import type { ReactNode } from 'react';
import { LASTS } from '../site/place.ts';
import type { Place } from '../site/place.ts';
import { WINDOWS } from '../luck/luck.ts';
import type { Go } from '../site/usePlace.ts';
import styles from './Body.module.css';

/** Everything under the panel. */
export function Body({ children }: { children: ReactNode }) {
  return <main className={styles.body}>{children}</main>;
}

export function Section({ title, children, intro }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {intro && <div className={styles.intro}>{intro}</div>}
      {children}
    </section>
  );
}

/** The two choices, written as a sentence. */
export function Settings({ place, go, withLast = true }: { place: Place; go: Go; withLast?: boolean }) {
  return (
    <p className={styles.settings}>
      {withLast && (
        <label>
          Counting{' '}
          <select value={place.last ?? ''} onChange={(e) => go({ last: Number(e.target.value) || undefined })}>
            <option value="">the whole season</option>
            {LASTS.map((n) => (
              <option key={n} value={n}>
                each team's last {n} games
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Form is an opponent's{' '}
        <select value={place.window} onChange={(e) => go({ window: Number(e.target.value) })}>
          {WINDOWS.map((n) => (
            <option key={n} value={n}>
              last {n} games
            </option>
          ))}
        </select>
      </label>
    </p>
  );
}
