# Smoke tests

Quick runs through the game in real browsers (Chrome's engine, Chromium, and Firefox), made with [Playwright](https://playwright.dev). They play through every kind of battle and a few quests and fail if a sprite or picture doesn't show up, or the page logs an error.

They only run when asked (`npm run smoke`). They're not part of `npm test`, the build or the deploy.

## Running them

```sh
npm run smoke:install                 # once per machine: downloads Chromium and Firefox for Playwright
npm run smoke                         # every test, in both browsers
npm run smoke -- --project=chrome     # just Chrome (Chromium)
npm run smoke -- --project=firefox    # just Firefox
npm run smoke -- quests               # just the files whose name has "quests" in it
npm run smoke -- --headed             # watch the browser while it plays
npx playwright show-report smoke-report   # the report of the last run, with screenshots and traces of failures
```

Playwright starts its own Vite dev server on port 5199 (see `playwright.config.ts` in the repo root) and stops it at the end. Failed tests leave a screenshot and a trace (a step-by-step recording) in `smoke-results/`; both folders are git-ignored.

## The same game every run

The game's dice are seeded. The tests open the page as `/?seed=12345` (or another number), and on the dev server a brand-new game and every playground Play use that seed (`src/ui/shared/smokeSeed.ts`), so each run rolls the same villages, quests, terrain and enemy moves. The built game ignores `?seed=`, so the live site is unchanged.

Each test gets a fresh browser with an empty save, so it always starts a new game. The online-save Worker (`/api/...`) is answered with "signed out", so no Worker or internet is needed.

## What every test checks

`helpers/fixtures.ts` watches the page during every test and fails it at the end if:

- the browser's console logged an error, or the page's code crashed;
- a picture (an `<img>` or a CSS background, like a sprite sheet or a tile) answered with an error or with something that isn't a picture.

`helpers/pictures.ts` checks a screen on the spot: every `<img>` decodes (that is, it really loaded), every `url(...)` in every element's style is fetched and must come back as a picture, and every unit on a battle board has a sprite with a size.

## The flows

| File | Test | What it does |
| --- | --- | --- |
| `battles.smoke.ts` | Convoy ambush | Playground, Convoy ambush map: Play, check the board (carts, troops, bandits), End turn, check the enemy's fight card and the board again |
| | Village gate defense | The same on the Village gate map (walls, gate doors) |
| | Regular quest map | A made-up hero, the default troops and enemies, and a boss, on random terrain |
| | Sea battle | Playground > Naval battle > Play: check the ships (none drawn as a stand-in box), End turn, check again |
| | Boarding battle | Sea battle, then sail your first ship up to the nearest enemy and press Board; on the deck's grid battle, check, End turn, check again |
| | Port raid | Playground > Naval battle > Port raid > Play: check the sea with the beach wall and its wall cannons, End turn, check again |
| `quests.smoke.ts` | Quest from seed 101, 202, 303 | A new game, then the first quest on the board, always taking the first choice, until its battle; each event's picture and the battle board are checked, and one turn is played |
| `newGame.smoke.ts` | Character maker | Name, gender, skin, hair style and color, spend all 8 points (Start stays greyed out until then), Start |
| | Map | The first village is locked; build a copper mine in the open village, the one nearest the castle (its count goes from 0 to 1) |
| | Keyboard | In the playground: Tab picks a unit, WASD / arrows move the gold arrow, Enter walks, the popup's cursor goes down to Wait and Enter picks it, Tab picks the next unit, then End turn |

## How the tests find things

The screens have `data-testid="..."` attributes just for these tests (players never see them), and the tests find elements with `page.getByTestId('...')`. Some carry a little state too, like `data-turn` on the turn bar, `data-count` on a building's count, `data-side` and `data-structure` on battle units, and `data-x`, `data-y`, `data-reachable` and `data-target` on the sea's tiles. Keep them when changing those screens.

The helpers in `helpers/` hold the steps the tests share: `newGame.ts` (open with a seed, make a character, open a tab), `battle.ts` (the playground, End turn and waiting for the enemies), `naval.ts` (the sea battle and boarding) and `pictures.ts` (the picture checks).

If a game change makes a quest seed stop reaching its battle (say, the hero now falls at an event), the test tries the next quest on the board; if that keeps failing, change the seed in `QUEST_SEEDS` at the top of `quests.smoke.ts`.
