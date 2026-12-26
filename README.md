# Football Luck Table

Which teams had it easy? Not by how good their opponents are over a season, but by how those opponents were doing on the
day. A team that kept meeting opponents in bad form was lucky.

Live at https://eyalhl.com/football-luck-table/

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev      # the site, at http://localhost:5173
npm test
npm run build
```

## Update the results

```bash
npm run update                                        # this season, every league
npm run update -- --league ligat-haal --season 2025   # one league, one season
npm run check                                         # check everything already stored
npm run crests                                        # fetch badges for teams that have none
```

`update` fetches a season, checks it and only then saves it. It refuses missing or repeated matches, unknown teams, and
results that don't add up to the official table, and says what is wrong. Commit the changed files in `data/` to publish them.

The Premier League, La Liga, Serie A, Bundesliga and Ligue 1 need a free [football-data.org](https://www.football-data.org/)
key for seasons from 2024-25 on. Put it in a file named `.env` as `API_KEY=...`.

### Every night

`.github/workflows/update.yml` runs the same update at 02:17 UTC, tries refused leagues again, publishes what passed the
checks and starts the deploy. If a league is still refused, it opens a GitHub issue that says why, and closes it once a later
night works. To run it now, use **Run workflow** on the Actions page. It reads the football-data.org key from the
repository secret `API_KEY`.

## The data

Everything the site shows comes from `data/`:

| File | What it holds |
| --- | --- |
| `leagues.json` | The leagues, how many teams they have, well-known groups such as the Big six, and where their results come from |
| `teams.json` | Every team once, with a fixed id and what each source calls it |
| `matches/<league>/<season>.json` | One season, one match per line. `2026` means 2026-27 |
| `corrections.json` | Known mistakes in the sources, with the reason for each fix |
| `crests/<team>.webp` | Club badges |

**A new season:** run `npm run update`. If a promoted team is new, the command names it; add it to `teams.json` and run it
again. The site lists a season as soon as its file exists.

**A new league:** add it to `leagues.json` and its teams to `teams.json`, then run
`npm run update -- --league <id> --all`. Nothing in the site's code changes.

## How luck is worked out

1. For every match, take the opponent's last 5 games before that day and count its points, out of 15.
2. Average that over all of a team's opponents. Lower is luckier.
3. Compare it with the league's average.

Games count on the day they were really played, so a postponed game uses the form of its new date. An opponent is judged
only after three games that season. The code is in `src/luck/`, apart from the pages, and has tests.

## Credits

Results: [football-data.org](https://www.football-data.org/), [openfootball](https://github.com/openfootball),
[TheSportsDB](https://www.thesportsdb.com/) and, for Ligat Ha'al, [RSSSF](https://www.rsssf.org/) (Roberto Di Maggio,
Karel Stokkermans and Kobi Hayat).
