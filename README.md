# Player site

The working parts of the silver-adventure site, with its look, characters, family
trees and story removed. It starts empty: every person, house, event and page is
added by the GM. The styling is a plain placeholder until a visual direction is
chosen.

```
frontend/src/app/   Angular 21 app: family tree, timeline, pages, GM notes
frontend/worker/    Cloudflare Worker: sign-in, saving, live updates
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
  by the Worker. Saving pushes the change to every open browser.
- `GM_PASSWORD` and `SESSION_SECRET` are Worker secrets, set with
  `wrangler secret put`. They are never stored in this repository.
- Without a valid GM sign-in, the Worker removes hidden people, events and pages,
  and all GM notes, before anything is sent. The GM/Player switch in the page is a
  convenience on top of that.
- `frontend/wrangler.jsonc` uses its own site name and bucket, so deploying this
  copy cannot overwrite the original site or read its saved world.

## Not built yet: a separate view for each player

There is one GM password and one shared player view. Giving each player their own
version needs:

1. A sign-in for each player, with the player's identity in the signed session.
   Today a session only records when it expires.
2. Per-player biographies on each person, plus who can see which person. Today
   there is one shared `notes` field and one known/hidden switch.
3. `toPlayerPeople`, `toPlayerEvents` and `toPlayerLore` in
   `frontend/src/app/models/projection.ts` taking the player as an input, and
   nothing being sent to a visitor who has not signed in. Today a visitor without a
   sign-in gets the shared player view.
4. Live updates sent per player. Today `frontend/worker/world-room.ts` sends the
   same payload to every open browser without checking who is connected.
5. Limits on repeated wrong passwords. There are none today.

Every filter must run in the Worker. A player's browser must never receive another
player's version, even hidden.

## Styling

Colours are in `:root` in `frontend/src/styles.scss`, house colours in
`frontend/src/app/models/house-colors.ts`. The small button icons are from
[Lucide](https://lucide.dev), an open source icon set.
