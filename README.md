# Player site

The working parts of the silver-adventure site, with its look, characters, family
trees and story removed. It starts empty: every person, house, event and page is
added by the GM.

```
frontend/src/app/   Angular 21 app: family tree, timeline, pages, GM notes
frontend/worker/    Cloudflare Worker: sign-in, saving, live updates
frontend/preview/   A copy of the site that runs without hosting, for trying it
tools/              Optional C# command line tool for spreadsheets (see tools/README.md)
data/               Empty starting files for that tool; not published with the site
```

## Running it

Needs Node 20.19+, 22.12+ or 24+.

```bash
cd frontend
npm install
npm start              # the pages, at http://localhost:4200
npm test               # app tests
npm run test:worker    # Worker tests
npm run build          # production build
```

`npm start` serves the pages only. `/api/*` needs the Worker, which runs with
`npx wrangler dev` after a build.

## How it works

- People, events and pages are stored as JSON in a Cloudflare R2 bucket and served
  by the Worker. Saving tells every open browser to fetch its own version again.
- Nothing about the world is sent without a sign-in. The GM signs in with the name
  `GM`. Players sign in with the name and password the GM sets under **Player
  logins**. Changing a password or removing a player ends their sessions at once.
- Each person has a biography that everyone knows, plus an optional version for each
  player that replaces it. The Worker removes every other player's version, hidden
  people, events and pages, GM notes and tags before sending anything.
- The GM chooses who sees each person, each person's parents, each event and each lore
  page: everyone, no one, or chosen players. A player added later doesn't see the items
  limited to chosen players until the GM ticks them. Generations are renumbered for each
  player, so a hidden person leaves no gap.
- The GM's texts are never rewritten. When a biography, event or page gives the full name
  of something its reader can't see, a **spoilers** button lists it for the GM.
- Events and lore pages can also have a version of their text per player.
- **Reveal** shows or hides one thing for one player at once, without saving other edits.
- Players see what is new or changed since they last looked, on any device. Counting starts
  at a player's first visit. Losing sight of something is never marked.
- **View as** shows the GM what one player sees.
- Eight wrong passwords for a name lock it for ten minutes on that connection.

This repository is public. Never commit passwords, or the campaign's people and
biographies. They belong in the site itself.

## Putting it online

It needs its own Cloudflare project, separate from the original site's.

1. Create an R2 bucket named `player-site-data`.
2. Create a Worker named `player-site` from this branch, with root directory
   `frontend`, build command `npm run build` and deploy command `npx wrangler deploy`.
3. Under the Worker's settings, add two secrets: `GM_PASSWORD`, and `SESSION_SECRET`
   set to a long random text. No one can sign in until both are set.
4. Sign in as `GM` and set each player's password under **Player logins**.

Changing `SESSION_SECRET` later signs everyone out and means setting every player's
password again.

## Trying it without hosting

`npm run build && node preview/build.mjs <folder>` makes a copy that runs the same
Worker code inside the page, with test people.

## Look

Black silhouettes and old book type on cream paper. Colours and type are in
`frontend/src/styles.scss`. Sources and licences are in [CREDITS.md](CREDITS.md).
