# react-mmo-fe

A single-player idle game at https://idle.cycat.dev. Income ticks up on its own, and later you recruit adventurers, send them on quests and fight grid battles. The full plan is the "React MMO plan" doc.

```sh
npm install
npm run dev      # local game
npm test         # game rule tests (Vitest)
npm run build    # builds into dist/
```

## Folders

- `src/game/` the game rules as plain functions, with their tests. No React, timers, `Math.random` or real clock in here, so a server can run the same code when multiplayer is added.
  - `applyAction(state, action)` returns the new state for every change.
  - Time comes in as an action: `{ type: 'tick', now, player }`.
- `src/ui/` the React screens. They read the state and send actions, nothing else.
- `src/content/` (later) the quest event JSON.

Money is stored as one copper number. 100 copper = 1 bronze, 100 bronze = 1 silver, 100 silver = 1 gold.

The game saves to this browser (localStorage) every 10 seconds and when the tab is hidden or closed.

## Deploy

Deploys as the Cloudflare Worker `react-mmo-fe` (see `wrangler.jsonc`) on idle.cycat.dev. Every push to main redeploys it.
