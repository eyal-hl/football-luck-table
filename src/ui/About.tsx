import styles from './About.module.css';

export function About() {
  return (
    <footer className={styles.about}>
      <div className={styles.text}>
        <h2>How luck is worked out</h2>
        <p>
          League position says how good a team is over a season. It doesn't say how they were doing the week you met them. So
          for every game we look at the opponent's last few results before that day, and average them over all of a team's
          opponents. The lower that is compared with the rest of the league, the luckier the team.
        </p>
        <p>
          Games count on the day they were really played. An opponent is only judged once it has played three games that season.
        </p>
        <p>
          Results come from <a href="https://www.football-data.org/">football-data.org</a>,{' '}
          <a href="https://github.com/openfootball">openfootball</a>, <a href="https://www.thesportsdb.com/">TheSportsDB</a> and,
          for Ligat Ha'al, <a href="https://www.rsssf.org/">RSSSF</a> (Roberto Di Maggio, Karel Stokkermans and Kobi Hayat).
        </p>
      </div>
    </footer>
  );
}
