import { useMemo } from 'react';
import { luckTable } from '../luck/luck.ts';
import type { LuckRow } from '../luck/luck.ts';
import { sideOf } from '../luck/words.ts';
import type { Side } from '../luck/words.ts';
import { teamName } from '../site/data.ts';
import { periodName } from '../site/format.ts';
import { Body, Section, Settings } from './Body.tsx';
import { Crest, CrestDisc } from './Crest.tsx';
import { Panel } from './Panel.tsx';
import styles from './PointsView.module.css';
import type { ViewProps } from './SeasonPage.tsx';
import { TooEarly } from './TooEarly.tsx';
import { useSize } from './useSize.ts';

/** Per game, so a team with games in hand isn't held back by them. */
const pointsOf = (r: LuckRow) => r.points / r.meetings.length;

const GROUPS: { title: string; text: string; side: Side; good?: boolean }[] = [
  { title: 'Doing it the hard way', text: 'Good points against opponents in good form.', side: 'unlucky', good: true },
  { title: 'Making the most of it', text: 'Good points, helped by opponents in bad form.', side: 'lucky', good: true },
  { title: 'Things could get better', text: 'Few points, but the opponents were at their best.', side: 'unlucky', good: false },
  { title: 'No excuses', text: 'Few points, even though the opponents were in bad form.', side: 'lucky', good: false },
  { title: 'Nothing to do with luck', text: 'Their opponents were about average, so the points are their own work.', side: 'even' },
];

export function PointsView({ place, go, season }: ViewProps) {
  const { window, last } = place;
  const { rows } = useMemo(() => luckTable(season.matches, { window, last }), [season, window, last]);
  if (!rows.length) return <TooEarly />;

  const average = rows.reduce((sum, r) => sum + pointsOf(r), 0) / rows.length;
  const byPoints = rows.toSorted((a, b) => pointsOf(b) - pointsOf(a));
  const members = (side: Side, good?: boolean) =>
    byPoints.filter((r) => sideOf(r.luck, window) === side && (good === undefined || pointsOf(r) >= average === good));
  const hardWay = members('unlucky', true)[0];
  const open = (team: string) => go({ view: 'table', team });

  return (
    <>
      <Panel
        tone="red"
        title={hardWay ? `${teamName(hardWay.team)} are doing it the hard way` : 'Nobody did it the hard way'}
        picture={<Scatter rows={rows} average={average} onPick={open} />}
      >
        <p>
          {hardWay
            ? `${periodName(place)} they won the most points of all the teams that kept meeting opponents in good form.`
            : `${periodName(place)} no team with good points was unlucky with its opponents.`}
        </p>
      </Panel>
      <Body>
        <Section
          title="Was it luck or were they good?"
          intro={
            <>
              <p>Tap a team to see its games.</p>
              <Settings place={place} go={go} />
            </>
          }
        >
          <div className={styles.groups}>
            {GROUPS.map(({ title, text, side, good }) => (
              <div key={title} className={styles.group}>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul>
                  {members(side, good).map((r) => (
                    <li key={r.team}>
                      <button onClick={() => open(r.team)}>
                        <Crest team={r.team} size={28} />
                        {teamName(r.team)}
                      </button>
                    </li>
                  ))}
                  {!members(side, good).length && <li>Nobody</li>}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      </Body>
    </>
  );
}

/** Lucky to the left as on the beam, more points further up. */
function Scatter({ rows, average, onPick }: { rows: LuckRow[]; average: number; onPick: (team: string) => void }) {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const radius = width < 500 ? 13 : 18;
  const maxLuck = Math.max(...rows.map((r) => Math.abs(r.luck)));
  const maxPoints = Math.max(...rows.map((r) => Math.abs(pointsOf(r) - average)));
  const cx = width / 2;
  const cy = height / 2;
  const x = (r: LuckRow) => cx - (r.luck / maxLuck) * (cx - radius - 14);
  const y = (r: LuckRow) => cy - ((pointsOf(r) - average) / maxPoints) * (cy - radius - 40);
  const label = { fontWeight: 700, fontSize: width < 500 ? 15 : 18 };

  return (
    <div ref={ref} className={styles.scatter}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Teams by luck and points. The groups below say the same in words.">
          <path d={`M0 ${cy}H${width}M${cx} 0V${height}`} stroke="var(--ink)" strokeWidth={2} />
          <text x={14} y={26} {...label}>Lucky, good points</text>
          <text x={width - 14} y={26} textAnchor="end" {...label}>Unlucky, good points</text>
          <text x={14} y={height - 14} {...label}>Lucky, few points</text>
          <text x={width - 14} y={height - 14} textAnchor="end" {...label}>Unlucky, few points</text>
          {rows.map((r) => (
            <g key={r.team} transform={`translate(${x(r)} ${y(r)})`} className={styles.team} onClick={() => onPick(r.team)}>
              <title>{`${teamName(r.team)}: ${r.points} points from ${r.meetings.length} games`}</title>
              <CrestDisc team={r.team} radius={radius} />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
