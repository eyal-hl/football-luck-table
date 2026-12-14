import type { ReactNode } from 'react';
import { sideOf } from '../luck/words.ts';
import { rowId, teamName } from '../site/data.ts';
import { SIDE_COLOUR } from './colours.ts';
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

/** How far from average: lucky to the left in blue, unlucky to the right in red, about average in grey. */
export function LuckBar({ luck, max, window }: { luck: number; max: number; window: number }) {
  const width = `${(Math.abs(luck) / max) * 50}%`;
  return (
    <span className={styles.axis}>
      <i style={{ width, [luck > 0 ? 'right' : 'left']: '50%', background: SIDE_COLOUR[sideOf(luck, window)] }} />
    </span>
  );
}

export function TeamRows({ children }: { children: ReactNode }) {
  return <ol className={styles.list}>{children}</ol>;
}
