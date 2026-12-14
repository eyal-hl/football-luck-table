import { useMemo, useState } from 'react';
import { luckRun, luckTable } from '../luck/luck.ts';
import type { LuckStep } from '../luck/luck.ts';
import { formKind, luckWord, sideOf } from '../luck/words.ts';
import { teamName } from '../site/data.ts';
import { dayName, monthName, seasonName } from '../site/format.ts';
import { Body, Section, Settings } from './Body.tsx';
import { GameCards } from './GameCard.tsx';
import { Panel } from './Panel.tsx';
import type { ViewProps } from './SeasonPage.tsx';
import styles from './SeasonView.module.css';
import { ResultsKey } from './Shape.tsx';
import { LuckBar, TeamRow, TeamRows } from './TeamRow.tsx';
import { TeamPicker } from './TeamPicker.tsx';
import { TooEarly } from './TooEarly.tsx';
import { useSize } from './useSize.ts';

const STORY = {
  lucky: 'Lucky overall: more opponents in bad form than most teams got.',
  even: 'About average overall: the good and bad luck evened out.',
  unlucky: 'Unlucky overall: more opponents in good form than most teams got.',
};

/** How many games in a row to call a spell. */
const SPELL = 5;

/** The stretch of games that added (or took) the most luck. */
function bestSpell(run: LuckStep[], sign: 1 | -1): LuckStep[] {
  const gain = (i: number) => sign * (run[i + SPELL - 1].total - (run[i - 1]?.total ?? 0));
  const starts = run.slice(SPELL - 1).map((_, i) => i);
  const start = starts.reduce((best, i) => (gain(i) > gain(best) ? i : best), 0);
  return run.slice(start, start + SPELL);
}

export function SeasonView({ place, go, season }: ViewProps) {
  const { window } = place;
  const { runs, rows } = useMemo(() => {
    const table = luckTable(season.matches, { window });
    return { rows: table.rows, runs: new Map(table.rows.map((r) => [r.team, luckRun(r, table.average)])) };
  }, [season, window]);
  if (!rows.length) return <TooEarly />;

  const row = rows.find((r) => r.team === place.team) ?? rows[0];
  const run = runs.get(row.team)!;
  const max = Math.max(...rows.map((r) => Math.abs(r.luck)));
  const name = teamName(row.team);

  return (
    <>
      <Panel
        tone="blue"
        title={`How ${name}'s luck added up`}
        picture={<RunChart key={row.team} run={run} others={[...runs.values()]} window={window} />}
      >
        <p>
          The line climbs when they met an opponent in bad form and drops when the opponent was in good form.{' '}
          {STORY[sideOf(row.luck, window)]}
        </p>
        <TeamPicker teams={rows.map((r) => r.team)} value={row.team} onChange={(team) => go({ team })} />
      </Panel>
      <Body>
        {run.length >= 2 * SPELL && (
          <Section title={`${name}'s turning points`} intro={<p>The five games in a row that helped most, and the five that hurt most.</p>}>
            <div className={styles.spells}>
              {([1, -1] as const).map((sign) => {
                const spell = bestSpell(run, sign);
                const days = [spell[0], spell[SPELL - 1]].map((s) => dayName(s.meeting.match.date));
                return (
                  <div key={sign} className={styles.spell}>
                    <h3>
                      {sign > 0 ? 'Luckiest spell' : 'Unluckiest spell'}: {days.join(' to ')}
                    </h3>
                    <GameCards meetings={spell.map((s) => s.meeting)} window={window} />
                  </div>
                );
              })}
              <ResultsKey />
            </div>
          </Section>
        )}
        <Section
          title={`Everyone in ${seasonName(place.season)}`}
          intro={
            <>
              <p>Tap a team to see its line.</p>
              <Settings place={place} go={go} withLast={false} />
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
                isOpen={r === row}
                onClick={() => {
                  go({ team: r.team });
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

const DAY = 24 * 60 * 60 * 1000;
const timeOf = (s: LuckStep) => Date.parse(s.meeting.match.date);

/** One team's luck by date, over every other team in grey. */
function RunChart({ run, others, window }: { run: LuckStep[]; others: LuckStep[][]; window: number }) {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const [picked, setPicked] = useState<number | null>(null);

  const all = others.flat();
  const start = Math.min(...all.map(timeOf)) - 4 * DAY;
  const end = Math.max(...all.map(timeOf)) + 4 * DAY;
  const reach = Math.max(...all.map((s) => Math.abs(s.total)));
  const left = 16;
  const right = width - 16;
  const middle = (height - 26) / 2 + 2;
  const x = (time: number) => left + ((time - start) / (end - start)) * (right - left);
  const y = (total: number) => middle - (total / reach) * (middle - 34);
  const line = (steps: LuckStep[]) => `M${x(start)} ${y(0)}` + steps.map((s) => `L${x(timeOf(s))} ${y(s.total)}`).join('');

  const months: Date[] = [];
  for (let d = new Date(start); ; ) {
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    if (d.getTime() >= end) break;
    months.push(d);
  }
  const every = Math.ceil(months.length / (width / 60));

  const pickNearest = (clientX: number) => {
    const at = clientX - ref.current!.getBoundingClientRect().left;
    const distance = (s: LuckStep) => Math.abs(x(timeOf(s)) - at);
    setPicked(run.reduce((best, s, i) => (distance(s) < distance(run[best]) ? i : best), 0));
  };
  const step = picked === null ? undefined : run[picked];
  const area = `${line(run)}L${x(timeOf(run[run.length - 1]))} ${y(0)}Z`;

  return (
    <div
      ref={ref}
      className={styles.chart}
      tabIndex={0}
      role="group"
      aria-label="Luck by date. Use the left and right arrows to go through the games."
      onPointerMove={(e) => pickNearest(e.clientX)}
      onPointerDown={(e) => pickNearest(e.clientX)}
      onPointerLeave={() => setPicked(null)}
      onBlur={() => setPicked(null)}
      onKeyDown={(e) => {
        const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!move) return;
        e.preventDefault();
        setPicked((p) => (p === null ? (move > 0 ? 0 : run.length - 1) : Math.min(run.length - 1, Math.max(0, p + move))));
      }}
    >
      {width > 0 && (
        <svg width={width} height={height} aria-hidden="true">
          <clipPath id="above">
            <rect width={width} height={middle} />
          </clipPath>
          <clipPath id="below">
            <rect y={middle} width={width} height={height} />
          </clipPath>
          {others.map((o, i) => (
            <path key={i} d={line(o)} className={styles.other} />
          ))}
          <path d={area} fill="var(--blue)" clipPath="url(#above)" />
          <path d={area} fill="var(--red)" clipPath="url(#below)" />
          <path d={`M0 ${middle}H${width}`} stroke="var(--ink)" strokeWidth={2} />
          <path d={line(run)} className={styles.line} />
          {months.map((m, i) =>
            i % every ? null : (
              <text key={i} x={x(m.getTime())} y={height - 8} fontSize={15}>
                {monthName(m)}
              </text>
            ),
          )}
          <text x={left} y={28} className={styles.side}>Luckier</text>
          <text x={left} y={height - 34} className={styles.side}>Unluckier</text>
          {step && <circle cx={x(timeOf(step))} cy={y(step.total)} r={8} fill="var(--yellow)" stroke="var(--ink)" strokeWidth={3} />}
        </svg>
      )}
      <p className={styles.tip} aria-live="polite" hidden={!step}>
        {step && (
          <>
            <b>{teamName(step.meeting.opponent)}</b>, {dayName(step.meeting.match.date)}
            <br />
            They came in {formKind(step.meeting.opponentPoints!, window)} form
          </>
        )}
      </p>
    </div>
  );
}
