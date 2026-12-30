# Frontend

The Angular app (`src/`) and the Cloudflare Worker (`worker/`). See the
[root README](../README.md) for how to run it and what is not built yet.

- `src/app/models/projection.ts` decides what players may see. The Worker and the
  app both use it.
- `src/app/services/view-mode.service.ts` holds the shared view mode, filters and
  selection for the tree and the timeline.
- `src/app/app.spec.ts` checks that nothing GM-only reaches the page in Player
  View. Add a case there for every new player-facing part.
