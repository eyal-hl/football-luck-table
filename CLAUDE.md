# Football Luck Table

A static React site that ranks teams by how lucky their fixtures were: the form their opponents were in on the day, not
their league position. `README.md` covers the commands, the data files and how luck is worked out; keep it true.

## Layers

Each layer only knows the ones above it.

- `data/`: the only source of truth. Never put results, team names or lists of seasons anywhere else.
- `src/model/types.ts`: the shapes stored in `data/`.
- `src/luck/`: form and luck, as pure functions with tests. `words.ts` turns numbers into words, so every page agrees on
  what "lucky" or "bad form" means.
- `src/site/`: loading `data/`, and the place you are at (kept in the address).
- `src/ui/`: the pages. No calculations that another page would need.
- `pipeline/`: the `update`, `check` and `crests` commands. Run directly by Node, so imports need their `.ts` ending.

## Rules

- Never type in or guess a result. Data comes in through `npm run update`. A mistake in a source goes in
  `data/corrections.json` with the reason and where the right answer is from.
- Form goes by the date a game was really played, never by round.
- Awarded matches count, cancelled ones never do.
- Pushing to `main` publishes the site. Work on a branch and open a pull request.
  Only the nightly results job (`.github/workflows/update.yml`) pushes to `main` directly, and only `data/matches/`.
- Before committing: `npm run lint`, `npm test` and `npm run build`.

## Look

Bauhaus: flat blue, red and yellow, thick black rules, circles, squares and triangles, one typeface (Jost).

- Blue means lucky or easy, red unlucky or hard, grey about average, on every page. Yellow means nothing.
- An opponent in bad form is a circle, okay a square, great a triangle.
- Say the finding in words first, then show it. Numbers and match lists appear only when someone opens a team. An earlier
  design full of numbers was rejected as overwhelming.
- Every page must work at 375 pixels wide.
