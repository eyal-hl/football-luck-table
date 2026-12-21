import { useMemo } from 'react';
import { pointsTable, reachedGameweek } from '../luck/table.ts';
import { crestOf, groupsOf, teamCode, teamName } from '../site/data.ts';
import { averageName, gameweeksName, plural } from '../site/format.ts';
import { Body, Section } from './Body.tsx';
import { Crest } from './Crest.tsx';
import styles from './MiniView.module.css';
import { Panel } from './Panel.tsx';
import { PointsTable, TableSettings } from './PointsTable.tsx';
import type { ViewProps } from './SeasonPage.tsx';
import { showTeam } from './showTeam.ts';
import { Skyline } from './Skyline.tsx';
import { TooEarly } from './TooEarly.tsx';

const TOP = 6;

/** A table of only the games between the teams you pick. */
export function MiniView({ place, go, season }: ViewProps) {
  const { window, order } = place;
  const end = useMemo(() => reachedGameweek(season.matches), [season]);
  const league = useMemo(() => pointsTable(season.matches), [season]);
  const to = Math.min(place.to ?? end, end);
  const from = Math.min(place.from ?? 1, to);

  const known = useMemo(() => new Set(league.map((r) => r.team)), [league]);
  const groups = [
    ...groupsOf(place.league).map((g) => ({ ...g, teams: g.teams.filter((t) => known.has(t)) })),
    { name: `Top ${TOP} now`, teams: league.slice(0, TOP).map((r) => r.team) },
  ];
  const picked = (place.teams ?? groups[0].teams).filter((t) => known.has(t));
  const rows = pointsTable(season.matches, { teams: picked, from, to, window, order });
  if (!end) return <TooEarly />;

  const isSame = (teams: string[]) => teams.length === picked.length && teams.every((t) => picked.includes(t));
  const toggle = (team: string) => go({ teams: picked.includes(team) ? picked.filter((t) => t !== team) : [...picked, team] });
  const games = rows.reduce((sum, r) => sum + r.meetings.length, 0) / 2;
  const isWhole = from === 1 && to === end;
  const leaders = rows.filter((r) => r.rank === 1);
  const enough = picked.length >= 2;

  return (
    <>
      {enough && games ? (
        <Panel
          tone="blue"
          title={leaders.length > 1 ? 'Nobody stands out yet' : `${teamName(rows[0].team)} come out on top`}
          picture={<Skyline rows={rows} order={order} onPick={(team) => showTeam(go, team)} />}
        >
          <p>
            Counting only the {plural(games, 'game')} these {picked.length} teams played against each other
            {isWhole ? '' : ` ${gameweeksName(from, to)}`}.{' '}
            {leaders.length === 1 &&
              `${teamName(rows[0].team)} won ${rows[0].won} of their ${rows[0].meetings.length} and have ${plural(rows[0].points, 'point')}${order === 'average' ? `, or ${averageName(rows[0].average)} a game` : ''}.`}
          </p>
        </Panel>
      ) : (
        <Panel tone="yellow" title={enough ? "These teams haven't met yet" : 'Pick at least two teams'}>
          <p>{enough ? 'Pick more teams or more gameweeks.' : 'You get a table of only the games between them.'}</p>
        </Panel>
      )}
      <Body>
        <Section title="Who's in?" intro={<p>Tap a badge to put a team in or take it out.</p>}>
          <div className={styles.quick}>
            {groups.map((g) => (
              <button key={g.name} aria-pressed={isSame(g.teams)} onClick={() => go({ teams: g.teams })}>
                {g.name}
              </button>
            ))}
            <button onClick={() => go({ teams: [] })} disabled={!picked.length}>
              Take all out
            </button>
          </div>
          <div className={styles.teams}>
            {league
              .map((r) => r.team)
              .sort((a, b) => teamName(a).localeCompare(teamName(b)))
              .map((team) => (
                <button key={team} title={teamName(team)} aria-label={teamName(team)} aria-pressed={picked.includes(team)} onClick={() => toggle(team)}>
                  <Crest team={team} size={34} />
                  {crestOf(team) && <span>{teamCode(team)}</span>}
                </button>
              ))}
          </div>
        </Section>
        {enough && (
          <Section
            title="Only games between them"
            intro={
              <>
                <p>Tap a team to see its games.</p>
                <TableSettings from={from} to={to} end={end} order={order} go={go} />
              </>
            }
          >
            <PointsTable rows={rows} place={place} go={go} />
          </Section>
        )}
      </Body>
    </>
  );
}
