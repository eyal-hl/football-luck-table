import type { Outcome } from '../luck/form.ts';
import type { FormKind } from '../luck/words.ts';
import styles from './Shape.module.css';

const RESULT: Record<Outcome, string> = { W: 'won', D: 'drew', L: 'lost' };

/** Last results, oldest first. Full is a win, half a draw, empty a defeat. */
export function Results({ outcomes }: { outcomes: Outcome[] }) {
  return (
    <span className={styles.results} role="img" aria-label={`Last games: ${outcomes.map((o) => RESULT[o]).join(', ')}`}>
      {outcomes.map((o, i) => (
        <i key={i} className={`${styles.dot} ${styles[o]}`} title={RESULT[o]} />
      ))}
    </span>
  );
}

export function ResultsKey() {
  return (
    <p className={styles.key}>
      <span>Dots are the opponent's games before this one:</span>
      {(['W', 'D', 'L'] as const).map((o) => (
        <span key={o}>
          <i className={`${styles.dot} ${styles[o]}`} />
          {RESULT[o]}
        </span>
      ))}
    </p>
  );
}

/** An opponent's form as a shape: a blue circle is bad form, a white square okay, a red triangle great. */
export function FormTag({ kind }: { kind: FormKind }) {
  return <span className={`${styles.tag} ${styles[kind]}`}>{kind} form</span>;
}
