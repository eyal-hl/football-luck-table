import type { Meeting } from '../luck/luck.ts';
import { formKind } from '../luck/words.ts';
import { dayName } from '../site/format.ts';
import { teamName } from '../site/data.ts';
import { Crest } from './Crest.tsx';
import styles from './GameCard.module.css';
import { FormTag, Results } from './Shape.tsx';

const RESULT = { W: 'won', D: 'drew', L: 'lost' };

/** One game: who the opponent was, how they were doing, and how it went. */
export function GameCard({ meeting, window }: { meeting: Meeting; window: number }) {
  const { match, opponent, isHome, goals, outcome, opponentForm, opponentPoints } = meeting;
  return (
    <li className={styles.card}>
      <Crest team={opponent} size={34} />
      <div>
        <b>{teamName(opponent)}</b>
        <p>
          {dayName(match.date)}, {isHome ? 'home' : 'away'}
          {outcome && goals && `, ${RESULT[outcome]} ${goals.join('–')}`}
          {match.status === 'awarded' && ' (decided by the league)'}
        </p>
        <p className={styles.form}>
          {opponentForm && opponentPoints !== null ? (
            <>
              <FormTag kind={formKind(opponentPoints, window)} />
              <Results outcomes={opponentForm.games.map((g) => g.outcome!).reverse()} />
            </>
          ) : (
            'Too early in the season to judge'
          )}
        </p>
      </div>
    </li>
  );
}

export function GameCards({ meetings, window }: { meetings: Meeting[]; window: number }) {
  return (
    <ul className={styles.cards}>
      {meetings.map((m) => (
        <GameCard key={`${m.match.round} ${m.match.date} ${m.opponent}`} meeting={m} window={window} />
      ))}
    </ul>
  );
}
