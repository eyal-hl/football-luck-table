import { LEAST_GAMES } from '../luck/luck.ts';
import { Panel } from './Panel.tsx';

export function TooEarly() {
  return (
    <Panel tone="yellow" title="Too early to say">
      <p>Teams need {LEAST_GAMES} games behind them before we can judge their form. Pick an earlier season meanwhile.</p>
    </Panel>
  );
}
