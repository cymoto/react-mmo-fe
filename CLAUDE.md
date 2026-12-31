# Notes for Claude

- Keep code small: short, well-named functions that say what they do, good OO principles, easy to read and change.
- Write every function as an arrow: `const name = (...) => ...` (exported: `export const name = ...`), never `function name() {}` or `function () {}`. Class methods stay methods. Arrows aren't hoisted, so define a function above any top-level code that calls it as the file loads (a table or constant built from it). `npm run lint` (ESLint, `eslint.config.js`) checks this.
- Add plenty of plain comments so someone new to React and game code (but who knows programming) can follow along.
- Use TDD for game rules (every folder in `src/` except `src/ui/`): write the failing test first. Visuals don't need tests.
- Game rules stay pure: `applyAction(state, action)`, no React, timers, `Math.random` or `Date.now()` outside `src/ui/`.
- Keep the black and teal look (colors in `src/index.css`; each screen's rules are in a `.css` file beside its code, imported in order by `src/index.css`; a few components, like `PoisonMark.tsx` and the naval and port screens, import their own).
- Build one phase of the plan at a time, and wait for the go-ahead before the next phase.
- Swarm (n): every new ask gets its own parallel worker straight away, for planning and questions as well as building, in its own git worktree. Nothing waits behind other work.
- Tests go in a `tests/` folder beside the files they test: `src/battle/attacks/combat.ts` is tested by `src/battle/attacks/tests/combat.test.ts`.
- Run `npm test`, `npm run lint` and `npm run build` before pushing.
- Smoke tests run only when n asks: `npm run smoke` (Playwright, Chrome and Firefox, see `smoke/README.md`). Screens keep the `data-testid` attributes they use.
- Keep the sprite templates in `public/art/sprites/templates/` (and the dialogue portrait templates in `public/art/portraits/templates/`) up to date with every art change (enemies, bosses, effects, weapons, armor, hero bodies, hair, unique heroes, portraits, animations, new rows): run `node scripts/draw-sprite-sheets.mjs` (it redraws the templates and the portraits too) and commit the templates with the art. A test in `scripts/sprite-templates/tests/` fails if a sheet has no template of the right size.
- Keep the READMEs up to date with every change (root `README.md`, `smoke/README.md`, `public/art/REPLACE-THE-ART.md` (every picture's file, size and place), `public/art/sprites/README.md`, `public/art/sprites/ANIMATION.md`, `public/art/backgrounds/README.md`, `scripts/naval/README.md`, `src/quests/story/data/README.md`, `src/uniqueHeroes/quests/README.md`, `src/config/newGameBook.README.md` (the new game book's story pages), and this file): when a change makes a path, list, number or step in one stale, fix it in the same change.
