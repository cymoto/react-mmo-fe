# react-mmo-fe

A single-player idle game at https://idle.cycat.dev. Income ticks up on its own, and later you recruit adventurers, send them on quests and fight grid battles. The full plan is the "React MMO plan" doc.

```sh
npm install
npm run dev      # local game
npm test         # game rule tests (Vitest)
npm run build    # builds into dist/
```

## Folders

The code is split by feature. Every folder but `src/ui/` holds game rules as plain functions. Each folder's tests sit in a `tests/` folder inside it (so `src/battle/combat.ts` is tested by `src/battle/tests/combat.test.ts`), with the test-only helpers like `testUnit.ts`. No React, timers, `Math.random` or real clock in the rules, so a server can run the same code when multiplayer is added.

| Folder | What's in it |
| --- | --- |
| `src/core/` | The game state, the actions and `applyAction(state, action)` (every change goes through it; time comes in as `{ type: 'tick', now, player }`), the seeded dice, and saving (`saveFormat.ts`, `cloudSave.ts`) |
| `src/economy/` | Coins and income |
| `src/heroes/` | Adventurers, stats, levels, the inn, the temple (deities, attribute points) and learning spells |
| `src/gear/` | Weapons and armor, the armory, loadouts and the store sections |
| `src/map/` | The world map: villages, buildings, convoys, raids and the world clock |
| `src/quests/` | The quest board and quest runs; `story/` is the event engine and `story/data/` the story JSON copied from Quest (see its README) |
| `src/battle/` | Grid battles: units, combat, spells, parrying, abilities; `ai/` is how enemies decide |
| `src/info/` | The Info tab's text (the encyclopedia) |
| `src/config/` | Every game number, one file per kind of thing |
| `src/ui/` | The React screens. They read the state and send actions, nothing else. `App.tsx` and `useGame.ts` sit at the top; one folder per tab (`home/`, `inn/`, `armory/`, `barracks/`, `magicAcademy/`, `temple/`, `quests/`, `mail/`, `info/`, `settings/`, `map/`, `naval/`), plus `battle/` (the grid in `board/`, the player's clicks in `controls/`, `fightCard/`, `effects/`, unit pictures in `units/`, and the quick-time games in `minigames/aim`, `strike`, `parry`, `spell`), `shared/` (small pieces used by several screens; words helpers in `shared/text/`), `art/` (picture paths), `saving/` and `tabs/` |

Money is stored as one copper number. 100 copper = 1 bronze, 100 bronze = 1 silver, 100 silver = 1 gold.

The Map tab (`src/ui/map/`, rules in `src/map/`) shows the kingdom (a castle the player names) in the middle and roads to 5 villages with random names. Each village can build any number of copper mines, alchemist shops (gunpowder), fletchers (arrows), mage outposts (magic crystals), temples (reverence), garrisons and stables. Every 30 minutes each village sends everything above its stockpile to the kingdom in a convoy you can watch on the map; it spends 30 minutes on the road (each stable makes it 10% faster, down to 10 minutes) and its load is added when it arrives. Raiders can hit a village (losing its stored resources) or a convoy (losing its load); garrisons make raids rarer and a bigger store makes a village likelier to beat them off. The kingdom earns 1 copper per second on its own. When the game is opened again it works out the time away, up to 8 hours, and shows the copper earned on Home.

A quest takes all the kingdom's supplies (`src/quests/questSupplies.ts`): bows use 1 arrow per attack, muskets 1 gunpowder, mortars 5, spells use magic crystals equal to their MP cost and miracles reverence equal to their Divinity cost (`src/battle/supplies.ts`). What's left comes back after the quest.

The Info tab (`src/ui/info/InfoScreen.tsx`, text from `src/info/encyclopedia.ts`) lists every weapon, armor, spell, miracle and enemy kind with its picture and what it does, read straight from the config files.

Every game number lives in a config file in `src/config/`, one per kind of thing: `buildings`, `weapons`, `armor`, `spells`, `miracles`, `enemies` and `enemyClasses`, `combat`, `adventurers`, `quests`, `terrain` and `map`. The map's pictures (castle, village, convoy, resource icons) are drawn by `scripts/draw-map-art.mjs`. Special enemies have abilities (`src/battle/abilities.ts`, set by `ability` in `src/config/enemies.ts`): the wraith drains life from every hero within 3 squares, the powder keg blows up, the bog slime regenerates, the rock troll's boulder splashes, the necromancer siphons HP and the ice wizard chills away MP. Adventurers can carry a secondary weapon and switch to it in battle without using their action. Only secondary weapons go in that slot (the parrying knife, throwing knives and hand crossbow, `SECONDARY_WEAPONS` in `src/config/weapons.ts`), and they can't be the main weapon. Each enemy kind has its own 36 x 36 picture drawn by `scripts/draw-enemy-art.mjs`, and armed enemies get a weapon beside them on the grid (`weaponArt` in `src/config/enemies.ts`; their own weapons are in `scripts/draw-weapon-art.mjs`).

The Inn (`src/heroes/inn.ts`) offers 3 recruits at a time and rolls new ones every 10 minutes. Each recruit has a random name and six stats rolled from 1 to 6 (`src/heroes/stats.ts`), and costs 50 copper per stat point. The roster holds 6 adventurers. HP, MP and Divinity are worked out from the stats, and `src/heroes/levels.ts` handles experience and level ups (4 skill points per level, 1 attribute point every 4th level). Random rolls use the seeded dice in `src/core/random.ts`, and the seed is saved in the game state.

The Armory (`src/gear/gear.ts`, `src/gear/armory.ts`) sells gear in sections (melee weapons, ranged weapons, armor; see `src/gear/storeSections.ts`). The Mortar hits with Wisdom from 5 to 10 tiles away, arcs over mountains, can't move and shoot, and its holder can't dodge. The Magic Academy (`src/ui/magicAcademy/MagicAcademyScreen.tsx`) teaches spells. Bought items go into the stash, and each item shows how many you own and how many are equipped. The Barracks (`src/ui/barracks/BarracksScreen.tsx`, `src/gear/loadout.ts`) lists your adventurers; open one to level them up (buy and spend attribute points, respec) and equip any owned item whose needs their stats meet (there are no classes). Items they can't use are greyed out. Each adventurer has a weapon slot and an armor slot, and armor adds to Toughness's cut to physical damage.

The Temple (`src/heroes/temple.ts`) has two parts: a store that teaches miracles (Heal, and Barrier, which makes an ally take 1 less damage from each hit for 3 turns; `src/battle/barrier.ts`), and Faith (pick or switch each adventurer's deity). The same rules file holds attribute points, which you buy and spend in the Barracks (the first is 20 bronze, each next one 50% more, per adventurer). You can pick a deity (`src/heroes/deities.ts`, two placeholders for now); switching to a different deity drops Faith to 0 for good. A respec (also in the Barracks) costs 10 bronze per level and puts stats back to their starting values, returning the added points. Gear the new stats can't use goes back to the stash.

Quests (`src/quests/questBoard.ts`, `src/quests/questRun.ts`) use Quest's tagged story events. The board shows 3 quests, each with a villain, 3 to 5 stops and its own seed. You pick up to 8 adventurers, then at each stop pick a choice, read what happened and continue. The party comes home with 10 bronze and 40 experience each per stop, and half the time one armory item, unless everyone has fallen. The event system lives in `src/quests/story/`: the loader checks the content when the game starts, `pickEvent` and `pickLocation` pick by weight with the quest's seeded dice, `composeEvent` fills the blanks and adds the shared choices, and effects, conditions and targets are lookup tables keyed by name. Each event shows its picture, copied from Quest (`assets/story/scenes`, 96 x 54 PNGs) into `public/art/events/`. Each choice shows its success chance and why when its result hangs on a check or a stat, like "(Bill, 5 STR, 50% success chance)" (`src/quests/story/odds.ts`). Every stop but the last is an event; the last stop is a grid battle (see below).

Grid battles (`src/battle/`, started by `src/quests/battleStop.ts`) are Fire Emblem style and turn-based on an 8 by 6 map. Each battle gets its own terrain from the quest's dice (`src/battle/terrain.ts`): grassy plains, mountains and lakes, with the two columns on each side kept clear and always a way across. Nobody can walk onto mountains or lakes; shots and spells fly over lakes but mountains block them (line of sight in `grid.ts`). On your turn you click an adventurer, a gold arrow follows the mouse over the blue tiles they can reach, and a click walks them there. Then they attack, cast a spell or miracle, or wait. Fireball and Lightning Bolt are aimed at a tile instead of a unit (`src/battle/aimedSpells.ts`): Fireball hits every enemy in a 3 x 3 square, and Lightning Bolt shoots 8 tiles in a straight line and hits the first unit in the way. Once everyone has acted (or you press End turn), each enemy walks toward the nearest adventurer and hits them if it can. You win when every enemy falls and lose when every adventurer does. The villain fights as a boss with one more minion than there are adventurers; quest events add or take away minions (`spawn`, `remove`), change the boss's HP (`boss`), and change the first enemy turn (`ambush`, `headstart`, `shield`, `slow`). The rules are pure functions (`playerTurn.ts`, `enemyPhase.ts`, `setup.ts`) and every roll uses the quest's seeded dice. The screen is in `src/ui/battle/`.

The game saves to this browser (localStorage) every 10 seconds and when the tab is hidden or closed. Old saves are upgraded to the current format in `src/core/saving/saveFormat.ts`.

## Deploy

Deploys as the Cloudflare Worker `react-mmo-fe` (see `wrangler.jsonc`) on idle.cycat.dev. Every push to main redeploys it.

## Gear and spell art

Every weapon, armor and spell has a small pixel picture in `public/art/` (`gear/<item id>.svg`, `spells/<spell id>.svg`). Spells and the grid's grass, mountain and lake tiles (`public/art/tiles/`) are 16 x 16 letter grids in `scripts/draw-gear-art.mjs`. Armor (a chibi head-to-toe figure, big helmet or hood, small body) and weapons are 72 x 84 anime pixel art drawn from shaded shapes in `scripts/draw-armor-art.mjs` and `scripts/draw-weapon-art.mjs`, which share `scripts/pixel-canvas.mjs`. Edit any of these scripts and run it with `node` to redraw. `src/ui/art/tests/art.test.ts` fails if an item or spell has no picture. In battle, picking an adventurer shows their gear, stats and spells left of the board, and clicking an enemy shows its numbers on the right (`src/battle/unitInfo.ts`, `src/ui/battle/UnitInfoPopup.tsx`). On the grid, an adventurer wearing armor is drawn as that armor's picture with their weapon beside them (`src/ui/battle/units/UnitSprite.tsx`); one with no armor keeps the plain figure. Hovering an enemy you can hit shows a forecast over the map with its dodge chance and your damage range (`src/battle/forecast.ts`, `src/ui/battle/ForecastPopup.tsx`). Damage rolls up to 30% up or down, 3% less per point of the attacker's Wisdom (`src/battle/combat.ts`). A physical hit is dodged 5% of the time for each point of Agility the target has over the attacker, up to 50% (none if the attacker is as quick).

## Saving online (Google sign-in)

Signed out, the game saves in the browser only (localStorage). Signed in with Google, it also saves online every 30 seconds and when the tab closes, and on opening it plays whichever save was played last (`src/core/saving/cloudSave.ts`). The page side is `src/ui/saving/useCloudSave.ts`, `src/ui/saving/cloudApi.ts` and `src/ui/saving/SaveBar.tsx`.

The Worker (`worker/index.ts`) answers `/api/*`: `google/start` and `google/callback` for sign-in (`worker/google.ts`, asking Google only for `openid email`), `me`, `save` (GET and PUT) and `signout`. Sessions are a 90-day cookie (`worker/sessions.ts`). Changes must come from the game's own page (the Worker checks the `Origin` header).

The D1 database is `react-mmo-fe`, with the tables in `migrations/0001_cloud_saves.sql` (`players`, `sessions`, `oauth_states`, `saves`). For a new migration, run just that file: `npx wrangler d1 execute react-mmo-fe --remote --file migrations/00NN_name.sql`.

Secrets, set in Cloudflare (Workers & Pages > react-mmo-fe > Settings > Variables and Secrets): `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, from a Google Cloud Web application OAuth client with the redirect URI `https://idle.cycat.dev/api/google/callback`. Until they're set, the sign-in button stays hidden.

The Home tab has a temporary **+100 all resources (test)** button (`src/core/testResources.ts`): 100 gold and 100 of each supply.

Every attack, spell, miracle and enemy ability plays as a fight card over the board (`src/ui/battle/fightCard/FightCard.tsx`, scenes recorded by `src/battle/scenes.ts`): the one acting on the left, everyone it affected grouped on the right, over the terrain under the first of them. The one acting jumps in, then each one affected shows what happened. When the defender is an adventurer who can parry, the parry arrow game starts at the jump inside the same card. New quick-time games go inside this card the same way.
