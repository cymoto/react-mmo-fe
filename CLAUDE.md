# Notes for Claude

- Keep code small: short, well-named functions that say what they do, good OO principles, easy to read and change.
- Add plenty of plain comments so someone new to React and game code (but who knows programming) can follow along.
- Use TDD for game rules (every folder in `src/` except `src/ui/`): write the failing test first. Visuals don't need tests.
- Game rules stay pure: `applyAction(state, action)`, no React, timers, `Math.random` or `Date.now()` outside `src/ui/`.
- Keep the black and teal look (colors in `src/index.css`).
- Build one phase of the plan at a time, and wait for the go-ahead before the next phase.
- Run `npm test` and `npm run build` before pushing.
