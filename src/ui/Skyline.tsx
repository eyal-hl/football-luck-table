import type { TableRow } from '../luck/table.ts';
import { teamName } from '../site/data.ts';
import { CrestDisc } from './Crest.tsx';
import styles from './Skyline.module.css';
import { useSize } from './useSize.ts';

/** The points table as a row of towers, best on the left. As many as fit. */
export function Skyline({ rows, onPick }: { rows: TableRow[]; onPick: (team: string) => void }) {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const isSmall = width < 500;
  const shown = rows.slice(0, Math.max(1, Math.floor(width / (isSmall ? 34 : 38))));
  const step = Math.min(110, (width - 24) / shown.length);
  const radius = Math.min(isSmall ? 20 : 26, step / 2 - 2);
  const left = (width - step * shown.length) / 2;
  const top = 2 * radius + 34;
  const most = Math.max(1, rows[0].points);

  return (
    <div ref={ref} className={styles.skyline}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Teams as towers, taller for more points. The list below has the same order.">
          <circle cx={width * 0.86} cy={height * 0.17} r={height * 0.11} fill="var(--yellow)" />
          {shown.map((r, i) => {
            const tall = (r.points / most) * (height - top - 12) + 12;
            return (
              <g key={r.team} transform={`translate(${left + step * (i + 0.5)} ${height - tall})`} className={styles.team} onClick={() => onPick(r.team)}>
                <title>{`${teamName(r.team)}: ${r.points} points`}</title>
                <rect x={-step / 2 + 2} width={step - 4} height={tall} fill="var(--ink)" />
                <g transform={`translate(0 ${-radius - 3})`}>
                  <CrestDisc team={r.team} radius={radius} />
                </g>
                {tall > 34 && (
                  <text y={25} textAnchor="middle" fill="#fff" fontWeight={700} fontSize={isSmall ? 15 : 19}>
                    {r.points}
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
