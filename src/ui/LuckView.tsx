import { useMemo, useState } from 'react';
import { luckTable } from '../luck/luck.ts';
import type { LuckRow } from '../luck/luck.ts';
import { formKind, luckWord } from '../luck/words.ts';
import { rowId, teamName } from '../site/data.ts';
import { plural, seasonName } from '../site/format.ts';
import type { Place } from '../site/place.ts';
import { Beam } from './Beam.tsx';
import { Body, Section, Settings } from './Body.tsx';
import { GameCards } from './GameCard.tsx';
import { Panel } from './Panel.tsx';
import type { ViewProps } from './SeasonPage.tsx';
import { ResultsKey } from './Shape.tsx';
import { LuckBar, TeamRow, TeamRows } from './TeamRow.tsx';
import { TooEarly } from './TooEarly.tsx';
import styles from './LuckView.module.css';

const periodName = ({ season, last }: Place) =>
  last ? `Over each team's last ${last} games of ${seasonName(season)}` : `In ${seasonName(season)}`;

export function LuckView({ place, go, season }: ViewProps) {
  const { window, last, team } = place;
  const { rows } = useMemo(() => luckTable(season.matches, { window, last }), [season, window, last]);
  if (!rows.length) return <TooEarly />;

  const luckiest = rows[0];
  const unluckiest = rows[rows.length - 1];
  const max = Math.max(...rows.map((r) => Math.abs(r.luck)));
  const show = (id: string) => {
    go({ team: id });
    requestAnimationFrame(() => document.getElementById(rowId(id))?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };

  return (
    <>
      <Panel
        tone="blue"
        title={`Luck leans towards ${teamName(luckiest.team)}`}
        picture={<Beam key={`${place.league} ${place.season}`} rows={rows} max={max} onPick={show} />}
      >
        <p>
          A team is lucky when it keeps meeting opponents in bad form. {periodName(place)} that was{' '}
          {teamName(luckiest.team)}. {teamName(unluckiest.team)} kept meeting teams at their best.
        </p>
      </Panel>
      <Body>
        <Section
          title="Who got the easy games?"
          intro={
            <>
              <p>Tap a team to see which opponents it met, and how they were doing at the time.</p>
              <Settings place={place} go={go} />
            </>
          }
        >
          <TeamRows>
            {rows.map((r) => (
              <TeamRow
                key={r.team}
                team={r.team}
                rank={r.rank}
                middle={<LuckBar luck={r.luck} max={max} />}
                word={luckWord(r.luck, window)}
                isOpen={team === r.team}
                onClick={() => go({ team: team === r.team ? undefined : r.team })}
              >
                <TeamGames row={r} window={window} />
              </TeamRow>
            ))}
          </TeamRows>
        </Section>
      </Body>
    </>
  );
}

/** A team's kindest and toughest games, with the rest a tap away. */
function TeamGames({ row, window }: { row: LuckRow; window: number }) {
  const [all, setAll] = useState(false);
  const rated = row.meetings.filter((m) => m.opponentPoints !== null);
  const count = (kind: string) => rated.filter((m) => formKind(m.opponentPoints!, window) === kind).length;
  const byForm = rated.toSorted((a, b) => a.opponentPoints! - b.opponentPoints!);

  return (
    <>
      <p className={styles.tell}>
        Out of {plural(rated.length, 'opponent')}, <b>{count('bad')} came in bad form</b> and{' '}
        <b>{count('great')} in great form</b>.
      </p>
      {all || rated.length <= 6 ? (
        <GameCards meetings={row.meetings} window={window} />
      ) : (
        <>
          <div className={styles.group}>
            <h3>Luckiest games</h3>
            <GameCards meetings={byForm.slice(0, 3)} window={window} />
          </div>
          <div className={styles.group}>
            <h3>Unluckiest games</h3>
            <GameCards meetings={byForm.slice(-3).reverse()} window={window} />
          </div>
          <button className={styles.all} onClick={() => setAll(true)}>
            Show all {row.meetings.length} games
          </button>
        </>
      )}
      <ResultsKey />
    </>
  );
}
