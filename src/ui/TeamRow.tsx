import type { ReactNode } from 'react';
import { rowId, teamName } from '../site/data.ts';
import { Crest } from './Crest.tsx';
import styles from './TeamRow.module.css';

interface TeamRowProps {
  team: string;
  rank: number;
  /** What the row shows between the name and the word. */
  middle: ReactNode;
  word: string;
  isOpen: boolean;
  onClick: () => void;
  /** Shown under the row when it is open. Without it the row is a plain choice. */
  children?: ReactNode;
}

export function TeamRow({ team, rank, middle, word, isOpen, onClick, children }: TeamRowProps) {
  return (
    <li className={styles.item} id={rowId(team)}>
      <button className={styles.row} aria-expanded={children === undefined ? undefined : isOpen} aria-pressed={children === undefined ? isOpen : undefined} onClick={onClick}>
        <span className={styles.rank}>{rank}</span>
        <Crest team={team} size={34} />
        <b>{teamName(team)}</b>
        <span className={styles.middle}>{middle}</span>
        <span className={styles.word}>{word}</span>
      </button>
      {isOpen && children && <div className={styles.more}>{children}</div>}
    </li>
  );
}

/** How far from average, lucky to the left in blue and unlucky to the right in red. */
export function LuckBar({ luck, max }: { luck: number; max: number }) {
  const width = `${(Math.abs(luck) / max) * 50}%`;
  return (
    <span className={styles.axis}>
      <i style={luck > 0 ? { width, right: '50%', background: 'var(--blue)' } : { width, left: '50%', background: 'var(--red)' }} />
    </span>
  );
}

export function TeamRows({ children }: { children: ReactNode }) {
  return <ol className={styles.list}>{children}</ol>;
}
