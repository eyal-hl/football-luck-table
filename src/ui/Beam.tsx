import type { CSSProperties } from 'react';
import type { LuckRow } from '../luck/luck.ts';
import { crestOf, teamName } from '../site/data.ts';
import styles from './Beam.module.css';
import { useSize } from './useSize.ts';

const TILT = 9;
const THICKNESS = 14;

interface Placed {
  team: string;
  x: number;
  y: number;
}

/** Put each badge where its luck says, stacking those that would overlap. Extremes go first so they touch the beam. */
function placeBadges(rows: LuckRow[], max: number, centre: number, reach: number, radius: number): Placed[] {
  const placed: { x: number; layer: number }[] = [];
  return rows
    .toSorted((a, b) => Math.abs(b.luck) - Math.abs(a.luck))
    .map(({ team, luck }) => {
      const x = centre - (luck / max) * reach;
      let layer = 0;
      while (placed.some((p) => p.layer === layer && Math.abs(p.x - x) < 2 * radius + 3)) layer++;
      placed.push({ x, layer });
      return { team, x, y: -(THICKNESS / 2 + radius + 2 + layer * (2 * radius + 4)) };
    });
}

/** Every team on a beam that tips towards the lucky side. */
export function Beam({ rows, max, onPick }: { rows: LuckRow[]; max: number; onPick: (team: string) => void }) {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const isSmall = width < 500;
  const radius = isSmall ? 13 : 19;
  const cx = width / 2;
  const cy = height * 0.62;
  const half = width * 0.46;
  const label = { y: height - 18, fontWeight: 900, fontSize: isSmall ? 18 : 24 };

  return (
    <div ref={ref} className={styles.beam}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Every team on a tilted beam, the luckiest at the low end. The list below has the same order.">
          <circle cx={width * 0.84} cy={height * 0.18} r={height * 0.12} fill="var(--yellow)" />
          <polygon points={`${cx},${cy + 4} ${cx + height * 0.2},${height} ${cx - height * 0.2},${height}`} fill="var(--red)" />
          <g transform={`translate(${cx} ${cy})`}>
            <g className={styles.tip} style={{ '--tilt': `${-TILT}deg` } as CSSProperties}>
              <rect x={-half} y={-THICKNESS / 2} width={half * 2} height={THICKNESS} fill="var(--ink)" />
              {placeBadges(rows, max, 0, half * 0.95, radius).map(({ team, x, y }) => (
                <g key={team} transform={`translate(${x} ${y})`} className={styles.badge} onClick={() => onPick(team)}>
                  <title>{teamName(team)}</title>
                  <circle r={radius} fill="#fff" stroke="var(--ink)" strokeWidth={2} />
                  <image
                    className={styles.level}
                    href={crestOf(team)}
                    x={-radius * 0.68}
                    y={-radius * 0.68}
                    width={radius * 1.36}
                    height={radius * 1.36}
                  />
                </g>
              ))}
            </g>
          </g>
          <text x={16} {...label}>
            Lucky
          </text>
          <text x={width - 16} textAnchor="end" {...label}>
            Unlucky
          </text>
        </svg>
      )}
    </div>
  );
}
