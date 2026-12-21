import { ORDERS } from '../luck/table.ts';
import type { Order, TableRow } from '../luck/table.ts';
import { averageName, plural } from '../site/format.ts';
import type { Place } from '../site/place.ts';
import type { Go } from '../site/usePlace.ts';
import body from './Body.module.css';
import { GameCards } from './GameCard.tsx';
import styles from './PointsTable.module.css';
import { ResultsKey } from './Shape.tsx';
import { TeamRow, TeamRows } from './TeamRow.tsx';

/** The table itself. Opening a team shows the games that were counted. */
export function PointsTable({ rows, place, go }: { rows: TableRow[]; place: Place; go: Go }) {
  return (
    <TeamRows>
      {rows.map((r) => (
        <TeamRow
          key={r.team}
          team={r.team}
          rank={r.rank}
          middle={
            <span className={styles.record}>
              <span>{r.won} won</span>
              <span>{r.drawn} drew</span>
              <span>{r.lost} lost</span>
              <span>
                {r.scored}–{r.conceded} goals
              </span>
            </span>
          }
          word={place.order === 'average' ? (r.meetings.length ? `${averageName(r.average)} a game` : 'No games') : plural(r.points, 'point')}
          isOpen={place.team === r.team}
          onClick={() => go({ team: place.team === r.team ? undefined : r.team })}
        >
          {r.meetings.length ? (
            <>
              <GameCards meetings={r.meetings.toReversed()} window={place.window} />
              <ResultsKey />
            </>
          ) : (
            <p>No games yet.</p>
          )}
        </TeamRow>
      ))}
    </TeamRows>
  );
}

interface TableSettingsProps {
  from: number;
  to: number;
  /** The last gameweek there is something to show for. */
  end: number;
  order: Order;
  go: Go;
}

/** Which games to count, from one gameweek to another, and what to sort by. */
export function TableSettings({ from, to, end, order, go }: TableSettingsProps) {
  const pick = (value: number, label: string, onPick: (week: number) => void) => (
    <label>
      {label}{' '}
      <select value={value} onChange={(e) => onPick(Number(e.target.value))}>
        {Array.from({ length: end }, (_, i) => i + 1).map((week) => (
          <option key={week}>{week}</option>
        ))}
      </select>
    </label>
  );
  const isAll = from === 1 && to === end;
  return (
    <div className={body.settings}>
      {/* Picking one end past the other brings the other along. */}
      {pick(from, 'From gameweek', (week) => go({ from: week, to: Math.max(week, to) }))}
      {pick(to, 'to', (week) => go({ from: Math.min(week, from), to: week }))}
      {!isAll && <button onClick={() => go({ from: 1, to: end })}>Whole season</button>}
      {!(to === end && from === Math.max(1, end - 4)) && (
        <button onClick={() => go({ from: Math.max(1, end - 4), to: end })}>Last 5 gameweeks</button>
      )}
      <label>
        Sort by{' '}
        <select value={order} onChange={(e) => go({ order: ORDERS.find((o) => o === e.target.value) })}>
          <option value="total">points</option>
          <option value="average">points per game</option>
        </select>
      </label>
    </div>
  );
}
