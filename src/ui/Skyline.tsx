import type { Order, TableRow } from '../luck/table.ts';
import { teamName } from '../site/data.ts';
import { averageName, plural } from '../site/format.ts';
import { CrestDisc } from './Crest.tsx';
import styles from './Skyline.module.css';
import { useSize } from './useSize.ts';

/** The points table as a row of towers, best on the left. As many as fit. */
export function Skyline({ rows, order, onPick }: { rows: TableRow[]; order: Order; onPick: (team: string) => void }) {
  const valueOf = (r: TableRow) => (order === 'average' ? r.average : r.points);
  const { ref, width, height } = useSize<HTMLDivElement>();
  const isSmall = width < 500;
  const shown = rows.slice(0, Math.max(1, Math.floor(width / (isSmall ? 34 : 38))));
  const step = Math.min(110, (width - 24) / shown.length);
  const radius = Math.min(isSmall ? 20 : 26, step / 2 - 2);
  const left = (width - step * shown.length) / 2;
  const top = 2 * radius + 34;
  const most = Math.max(1, valueOf(rows[0]));

  // A narrow tower has room for one decimal; the list has the exact figure.
  const label = (r: TableRow) =>
    order === 'total' ? r.points : step < 40 ? r.average.toFixed(1) : averageName(r.average);

  return (
    <div ref={ref} className={styles.skyline}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Teams as towers, taller for more points or more points per game. The list below has the same order.">
          <circle cx={width * 0.86} cy={height * 0.17} r={height * 0.11} fill="var(--yellow)" />
          {shown.map((r, i) => {
            const tall = (valueOf(r) / most) * (height - top - 12) + 12;
            return (
              <g key={r.team} transform={`translate(${left + step * (i + 0.5)} ${height - tall})`} className={styles.team} onClick={() => onPick(r.team)}>
                <title>{`${teamName(r.team)}: ${plural(r.points, 'point')} from ${plural(r.meetings.length, 'game')}`}</title>
                <rect x={-step / 2 + 2} width={step - 4} height={tall} fill="var(--ink)" />
                <g transform={`translate(0 ${-radius - 3})`}>
                  <CrestDisc team={r.team} radius={radius} />
                </g>
                {tall > 34 && (
                  <text y={25} textAnchor="middle" fill="#fff" fontWeight={700} fontSize={isSmall || (order === 'average' && step < 50) ? 14 : 19}>
                    {label(r)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
