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
- Houses belong to nations. The GM keeps the list under **Houses**, and people, filters and
  event tags pick from it. Players see a house only once they can see someone in it.
- **+ Person** can be filled in from a PDF made by the NPC creator, and **Import** takes
  such a PDF too. The new person starts hidden, and the stats and notes go into the GM notes,
  which are never sent to players. The PDF is read in the browser and isn't uploaded.
- The **NPC Creator** (`frontend/public/npc-creator/`, plain scripts) builds NPCs by the game's rules on the
  Character Creator's pages: it loads that creator's `creator.css`, `basics.js`, `tell.js`, `reminders.js`, `pdf.js`
  and `choose.js`, and has its own words, terms and parts. It never blocks a choice that breaks a rule. It only says so.
  Only the GM can open its address, and the NPCs are never sent to anyone else. Its rules are numbers and short notes
  with page references, not the rulebook's text. The GM can choose their own rulebook PDF there; it is kept in that
  browser only (`book.js`).
- The **NPC Tracker** (`tracker.js`) is the NPC Creator's first page: every NPC with their ratings for each player
  character and for the group, house, villain rank, notes and PDF sheet. An NPC needs no numbers to be in it.
  Finishing an NPC who has a house puts them on its family tree, hidden from players (`worker/npc-tree.ts`).
  Later changes follow only where the GM hasn't typed something else on the tree, and never where a player can already see it.
  Deleted NPCs can be brought back for 30 days. Everything is stored under `_private/`.
- The **Character Creator** (`frontend/public/character-creator/`, plain scripts) takes a player through
  the rulebook's nine steps. The GM opens it for each player under **Settings**, writes the premise that
  players read first, sees every character while it is being made, and approves it (`gm/`, sent only to
  the GM). A character reaches a family tree only if the GM adds it there. It shares `rules.js`,
  `spells.js`, `faces.js` and `sheet.js` with the NPC Creator. Players are sent only their own characters and limits.
- **Choose for me** (`choose.js` works it out, `choose-ui.js` shows it) suggests numbers, spells and gear for one part
  of a character, with a reason for each. It is off until the GM turns it on for a player under **Settings**, and other
  players' pages never load it. It changes nothing until the player accepts, and never fills in names, looks or story.
- **Export** downloads everything as one file, and **Import** loads such a file as unsaved
  edits. A file with only some of the lists replaces only those.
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

The site runs on the Cloudflare Worker `age-of-aether-campaign`. Cloudflare builds and
deploys the production branch by itself after every push or merge to it.

- The Worker needs two secrets: `GM_PASSWORD`, and `SESSION_SECRET` set to a long random
  text. No one can sign in until both are set.
- It saves to the R2 bucket `age-of-aether-world-data`, in the folders `player-site/` and
  `_private/`. Files outside those belong to the site it replaced and are never read.
- After the first deploy, sign in as `GM`, set each player's password under **Player
  logins**, and check the nations and houses under **Houses**. The list there starts from
  `worker/starting-nations.ts` until the GM saves it.

Changing `SESSION_SECRET` later signs everyone out and means setting every player's
password again.

## Trying it without hosting

`npm run build && node preview/build.mjs <folder>` makes a copy that runs the same
Worker code inside the page, with test people.

## For every reader

The site follows WCAG 2.1 AA. When changing it:

- Panels over the page are `<dialog appModal>`. That gives them Escape, a kept keyboard focus and the way back.
- A message that appears goes inside an element with `role="status"` or `role="alert"` that is always there.
- Words only screen readers get (`sr-only`, `sr` in the NPC Creator) must never name someone the reader can't see.
- `sheet.js` writes an outline into the PDF. New text or fields go through its `text` and `field`, inside the part they belong to.

## Look

Black silhouettes and old book type on parchment, with a locomotive green bar and brass trim. Colours and type are in
`frontend/src/styles.scss`. Sources and licences are in [CREDITS.md](CREDITS.md).
