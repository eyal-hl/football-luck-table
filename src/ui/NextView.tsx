import { useMemo } from 'react';
import { upcoming } from '../luck/luck.ts';
import type { Meeting, UpcomingRow } from '../luck/luck.ts';
import { formKind, runWord } from '../luck/words.ts';
import { seasonsOf, teamName } from '../site/data.ts';
import { seasonName } from '../site/format.ts';
import { Body, Section, Settings } from './Body.tsx';
import { Crest } from './Crest.tsx';
import { GameCards } from './GameCard.tsx';
import styles from './NextView.module.css';
import { Panel } from './Panel.tsx';
import type { ViewProps } from './SeasonPage.tsx';
import { ResultsKey } from './Shape.tsx';
import { TeamRow, TeamRows } from './TeamRow.tsx';
import { TooEarly } from './TooEarly.tsx';

const GAMES = 5;

export function NextView({ place, go, season }: ViewProps) {
  const { window, team } = place;
  const rows = useMemo(() => upcoming(season.matches, GAMES, window), [season, window]);

  if (!rows.length) {
    if (season.matches.some((m) => m.status === 'scheduled')) return <TooEarly />;
    const newest = seasonsOf(place.league)[0];
    return (
      <Panel tone="yellow" title={`${seasonName(place.season)} is over`}>
        <p>There are no games left to look ahead to.</p>
        {newest !== place.season && (
          <button className={styles.go} onClick={() => go({ season: newest })}>
            Go to {seasonName(newest)}
          </button>
        )}
      </Panel>
    );
  }

  const average = rows.reduce((sum, r) => sum + r.opponents, 0) / rows.length;
  const easiest = rows[0];
  const hardest = rows[rows.length - 1];

  return (
    <>
      <Panel
        tone="yellow"
        title={`${teamName(easiest.team)} have the easiest games ahead`}
        picture={
          <div className={styles.lanes}>
            <Lane title="Easiest" row={easiest} window={window} />
            <Lane title="Hardest" row={hardest} window={window} />
          </div>
        }
      >
        <p>
          Judged by how each team's next {GAMES} opponents are doing right now. It can change by the time they meet.
        </p>
      </Panel>
      <Body>
        <Section
          title="Who has it easy next?"
          intro={
            <>
              <p>Tap a team to see its next games.</p>
              <Settings place={place} go={go} withLast={false} />
              <p className={styles.key}>
                <span>Opponent in</span>
                {(['bad', 'okay', 'great'] as const).map((kind) => (
                  <span key={kind}>
                    <i className={`${styles.mark} ${styles[kind]}`} /> {kind} form
                  </span>
                ))}
              </p>
            </>
          }
        >
          <TeamRows>
            {rows.map((r) => (
              <TeamRow
                key={r.team}
                team={r.team}
                rank={r.rank}
                middle={
                  <span className={styles.strip}>
                    {r.meetings.map((m) => (
                      <span key={m.match.date + m.opponent} className={styles.small}>
                        <Crest team={m.opponent} size={28} named />
                        <i className={`${styles.mark} ${kindClass(m, window)}`} />
                      </span>
                    ))}
                  </span>
                }
                word={runWord(average - r.opponents, window)}
                isOpen={team === r.team}
                onClick={() => go({ team: team === r.team ? undefined : r.team })}
              >
                <GameCards meetings={r.meetings} window={window} />
                <ResultsKey />
              </TeamRow>
            ))}
          </TeamRows>
        </Section>
      </Body>
    </>
  );
}

const kindClass = (m: Meeting, window: number) =>
  m.opponentPoints === null ? '' : styles[formKind(m.opponentPoints, window)];

/** A team and its next opponents, each standing on the shape of its form. */
function Lane({ title, row, window }: { title: string; row: UpcomingRow; window: number }) {
  return (
    <div className={styles.lane}>
      <p className={styles.who}>
        <Crest team={row.team} size={34} />
        <span>
          {title}: <b>{teamName(row.team)}</b>
        </span>
      </p>
      <div className={styles.run}>
        {row.meetings.map((m) => (
          <span key={m.match.date + m.opponent} className={`${styles.big} ${kindClass(m, window)}`}>
            <span>
              <Crest team={m.opponent} size={40} named />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
