import { useMemo, useState } from 'react';
import { luckTable } from '../luck/luck.ts';
import type { LuckRow } from '../luck/luck.ts';
import { formKind, luckWord } from '../luck/words.ts';
import { rowId, teamName } from '../site/data.ts';
import { periodName, plural } from '../site/format.ts';
import { Beam } from './Beam.tsx';
import { Body, Section, Settings } from './Body.tsx';
import { GameCards } from './GameCard.tsx';
import { Panel } from './Panel.tsx';
import type { ViewProps } from './SeasonPage.tsx';
import { ResultsKey } from './Shape.tsx';
import { LuckBar, TeamRow, TeamRows } from './TeamRow.tsx';
import { TooEarly } from './TooEarly.tsx';
import styles from './LuckView.module.css';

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
                middle={<LuckBar luck={r.luck} max={max} window={window} />}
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

/** How many games to show before the rest are asked for. */
const LATEST = 6;

/** A team's games, newest first: the latest few, with the rest a tap away. */
function TeamGames({ row, window }: { row: LuckRow; window: number }) {
  const [all, setAll] = useState(false);
  const count = (kind: string) =>
    row.meetings.filter((m) => m.opponentPoints !== null && formKind(m.opponentPoints, window) === kind).length;
  const games = row.meetings.toReversed();
  const isShort = all || games.length <= LATEST;

  return (
    <>
      <p className={styles.tell}>
        Out of {plural(row.rated, 'opponent')}, <b>{count('bad')} came in bad form</b> and{' '}
        <b>{count('great')} in great form</b>.
      </p>
      <div className={styles.group}>
        <h3>{all ? 'All games' : 'Latest games'}</h3>
        <GameCards meetings={isShort ? games : games.slice(0, LATEST)} window={window} />
      </div>
      {!isShort && (
        <button className={styles.all} onClick={() => setAll(true)}>
          Show all {games.length} games
        </button>
      )}
      <ResultsKey />
    </>
  );
}
