import { useMemo } from 'react';
import { pointsTable, reachedGameweek } from '../luck/table.ts';
import { teamName } from '../site/data.ts';
import { gameweeksName, plural } from '../site/format.ts';
import { Body, Section } from './Body.tsx';
import { Panel } from './Panel.tsx';
import { Gameweeks, PointsTable } from './PointsTable.tsx';
import type { ViewProps } from './SeasonPage.tsx';
import { showTeam } from './showTeam.ts';
import { Skyline } from './Skyline.tsx';
import { TooEarly } from './TooEarly.tsx';

/** The league table of only some gameweeks: the last five, until others are picked. */
export function FormView({ place, go, season }: ViewProps) {
  const { window } = place;
  const end = useMemo(() => reachedGameweek(season.matches), [season]);
  const to = Math.min(place.to ?? end, end);
  const from = Math.min(place.from ?? Math.max(1, to - 4), to);
  const rows = useMemo(() => pointsTable(season.matches, { from, to, window }), [season, from, to, window]);
  if (!end) return <TooEarly />;

  const best = rows[0];
  const worst = rows[rows.length - 1];
  const when = gameweeksName(from, to);

  return (
    <>
      <Panel
        tone="red"
        title={`${teamName(best.team)} were the best team ${when}`}
        picture={<Skyline rows={rows} onPick={(team) => showTeam(go, team)} />}
      >
        <p>
          They won {plural(best.points, 'point')} from {plural(best.meetings.length, 'game')}. {teamName(worst.team)} did
          worst, with {plural(worst.points, 'point')} from {worst.meetings.length}.
        </p>
      </Panel>
      <Body>
        <Section
          title="The table for those weeks"
          intro={
            <>
              <p>Only games from the gameweeks you pick count. Tap a team to see them.</p>
              <Gameweeks from={from} to={to} end={end} go={go} />
            </>
          }
        >
          <PointsTable rows={rows} place={place} go={go} />
          <p>A postponed game counts in the gameweek it belonged to, whenever it was played.</p>
        </Section>
      </Body>
    </>
  );
}
