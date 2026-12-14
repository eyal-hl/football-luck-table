import { seasonName } from '../site/format.ts';
import { leagues, seasonsOf } from '../site/data.ts';
import { VIEWS, placeSearch } from '../site/place.ts';
import type { Place } from '../site/place.ts';
import type { Go } from '../site/usePlace.ts';
import styles from './Header.module.css';

export function Header({ place, go }: { place: Place; go: Go }) {
  return (
    <header className={styles.header}>
      <a className={styles.brand} href={import.meta.env.BASE_URL}>
        Luck Table
      </a>
      <label className={styles.pick}>
        <span className="visually-hidden">League</span>
        <select value={place.league} onChange={(e) => go({ league: e.target.value, team: undefined })}>
          {leagues.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      {/* Team history shows every season at once. */}
      {place.view !== 'history' && (
        <label className={styles.pick}>
          <span className="visually-hidden">Season</span>
          <select value={place.season} onChange={(e) => go({ season: Number(e.target.value) })}>
            {seasonsOf(place.league).map((s) => (
              <option key={s} value={s}>
                {seasonName(s)}
              </option>
            ))}
          </select>
        </label>
      )}
      <nav className={styles.nav} aria-label="Pages">
        {VIEWS.map((v) => (
          <a
            key={v.id}
            href={placeSearch({ ...place, view: v.id })}
            aria-current={v.id === place.view ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              go({ view: v.id });
            }}
          >
            {v.name}
          </a>
        ))}
      </nav>
    </header>
  );
}
