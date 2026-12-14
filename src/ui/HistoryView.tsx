import { use, useMemo } from 'react';
import { DEFAULT_WINDOW } from '../luck/luck.ts';
import { LEAST_SEASONS, leagueHistory } from '../luck/seasons.ts';
import type { SeasonLuck } from '../luck/seasons.ts';
import { luckWord, sideOf } from '../luck/words.ts';
import { leagues, loadLeague, teamName } from '../site/data.ts';
import { plural, seasonName } from '../site/format.ts';
import type { Place } from '../site/place.ts';
import type { Go } from '../site/usePlace.ts';
import { Body, Section, Settings } from './Body.tsx';
import { SIDE_COLOUR } from './colours.ts';
import styles from './HistoryView.module.css';
import { Panel } from './Panel.tsx';
import { TeamPicker } from './TeamPicker.tsx';
import { LuckBar, TeamRow, TeamRows } from './TeamRow.tsx';

export function HistoryView({ place, go }: { place: Place; go: Go }) {
  const { window } = place;
  const files = use(loadLeague(place.league));
  const teams = useMemo(() => leagueHistory(files, window), [files, window]);
  const regulars = teams.filter((t) => t.count >= LEAST_SEASONS);

  const picked = teams.find((t) => t.team === place.team) ?? regulars[0];
  const name = teamName(picked.team);
  const sides = picked.seasons.flatMap((s) => (s.luck === null ? [] : [sideOf(s.luck, window)]));
  const count = (side: string) => sides.filter((s) => s === side).length;
  // Never zoomed in so far that an average season looks like a big one.
  const max = Math.max((1.2 * window) / DEFAULT_WINDOW, ...picked.seasons.map((s) => Math.abs(s.luck ?? 0)));
  const maxAverage = Math.max(...regulars.map((t) => Math.abs(t.average)));
  const league = leagues.find((l) => l.id === place.league)!.name;

  return (
    <>
      <Panel
        tone="yellow"
        title={`${name} were lucky in ${count('lucky')} of ${plural(picked.count, 'season')}`}
        picture={<Seasons seasons={picked.seasons} max={max} window={window} onPick={(season) => go({ view: 'table', season, team: picked.team })} />}
      >
        <p>
          They were unlucky in {count('unlucky')} and about average in {count('even')}. Tap a season to see its games. A gap
          means they weren't in the {league}.
        </p>
        <TeamPicker teams={teams.map((t) => t.team)} value={picked.team} onChange={(team) => go({ team })} />
      </Panel>
      <Body>
        <Section
          title="Who has been lucky for years?"
          intro={
            <>
              <p>
                Average luck since {seasonName(files[0].season)}, for teams with at least {LEAST_SEASONS} seasons in the
                league. Luck mostly evens out over the years, so small differences mean little.
              </p>
              <Settings place={place} go={go} withLast={false} />
            </>
          }
        >
          <TeamRows>
            {regulars.map((t, i) => (
              <TeamRow
                key={t.team}
                team={t.team}
                rank={i + 1}
                middle={<LuckBar luck={t.average} max={maxAverage} window={window} />}
                word={plural(t.count, 'season')}
                isOpen={t === picked}
                onClick={() => {
                  go({ team: t.team });
                  globalThis.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
          </TeamRows>
        </Section>
      </Body>
    </>
  );
}

/** A bar for every season: up in blue when lucky, down in red when unlucky, grey when about average. */
function Seasons({ seasons, max, window, onPick }: { seasons: SeasonLuck[]; max: number; window: number; onPick: (season: number) => void }) {
  return (
    <div className={styles.seasons}>
      <span className={styles.up}>Lucky</span>
      <span className={styles.down}>Unlucky</span>
      {seasons.map(({ season, luck }) => {
        const label = `${String(season).slice(2)}/${String((season + 1) % 100).padStart(2, '0')}`;
        if (luck === null)
          return (
            <span key={season} className={styles.season}>
              <span className={styles.label}>{label}</span>
            </span>
          );
        const height = `${(Math.abs(luck) / max) * 50}%`;
        const bar = { height, [luck > 0 ? 'bottom' : 'top']: '50%', background: SIDE_COLOUR[sideOf(luck, window)] };
        const text = `${seasonName(season)}: ${luckWord(luck, window)}`;
        return (
          <button key={season} className={styles.season} title={text} aria-label={text} onClick={() => onPick(season)}>
            <span className={styles.track}>
              <i style={bar} />
            </span>
            <span className={styles.label}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
