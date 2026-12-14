import type { ReactNode } from 'react';
import styles from './Panel.module.css';

interface PanelProps {
  tone: 'blue' | 'red' | 'yellow';
  /** The finding, as a headline. */
  title: string;
  /** What it means, in a sentence or two. */
  children: ReactNode;
  picture?: ReactNode;
}

/** The top of every page: what we found on the left, the picture that shows it on the right. */
export function Panel({ tone, title, children, picture }: PanelProps) {
  return (
    <section className={styles.panel} data-picture={picture ? true : undefined}>
      <div className={`${styles.say} ${styles[tone]}`}>
        <h1>{title}</h1>
        <div className={styles.text}>{children}</div>
      </div>
      {picture && <div className={styles.picture}>{picture}</div>}
    </section>
  );
}
