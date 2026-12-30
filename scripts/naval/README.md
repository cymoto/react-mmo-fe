# Naval art scripts

These scripts draw the naval battle pictures by code into `public/art/naval/`.
Each picture is an SVG made of 1 x 1 pixel squares, so it stays sharp at any size.

To swap one of these for a PNG you drew (same size), run `npm run png-to-svg -- <your.png> public/art/naval/<file>.svg`; see
[`public/art/REPLACE-THE-ART.md`](../../public/art/REPLACE-THE-ART.md). Running the scripts below draws over it again.

## Run

```
node scripts/naval/draw-naval-art.mjs                                   # draws every picture
python3 scripts/naval/preview-naval-art.py naval-preview.png            # optional: one PNG of them all, 6x bigger
```

## The pictures

| File | Size (pixels) | What it is | Drawn by |
| --- | --- | --- | --- |
| `ships/transport-side.svg` | 48 x 72 | Transport (player): short, deep and wide with a blunt bow, one mast up front with two white sails, and an open deck of crates, barrels and a cargo hatch for riflemen. No cannons | `draw-ship-kinds.mjs` |
| `ships/escort-side.svg` | 48 x 72 | Escort (player): slim with a raked bow and a bowsprit, two masts of white sails and a jib, 4 cannon ports | `draw-ship-kinds.mjs` |
| `ships/ship-of-the-line-side.svg` | 48 x 72 | Ship of the Line (player): long dark hull with a gold stripe between two gun decks of 4 ports (8), three tall masts of white sails, a jib, a raised stern with lit windows and a lantern | `draw-ship-kinds.mjs` |
| `ships/skiff-side.svg` | 48 x 72 | Skiff (pirate): small and low, dark wood, one slanted black triangular (lateen) sail with a white skull, 2 cannon ports | `draw-ship-kinds.mjs` |
| `ships/skirmisher-side.svg` | 48 x 72 | Skirmisher (pirate): medium, dark wood with a dark red stripe, two masts of black sails (the big one with a skull), 4 cannon ports | `draw-ship-kinds.mjs` |
| `ships/raider-side.svg` | 48 x 72 | Raider (pirate): big, dark wood with a red stripe, three masts of black sails (the middle big one with a skull), 6 cannon ports | `draw-ship-kinds.mjs` |
| `ships/<kind>-up.svg` | 48 x 72 | Each of the six kinds sailing UP the screen, away from us: its stern (the flat back end, with the rudder; lit windows and two lanterns on the Ship of the Line) and its deck stretching away to the bow, its sails seen from behind across the ship (a pirate's skull on the near mast's big sail), and its cannons poking out of both sides | `end-views.mjs` |
| `ships/<kind>-down.svg` | 48 x 72 | Each of the six kinds sailing DOWN the screen, toward us: its pointed bow coming at us with the bow wave, its deck stretching back to the raised stern, its sails seen from the front, the jib and bowsprit over the bow, and its cannons poking out of both sides | `end-views.mjs` |
| `beach-wall.svg` | 48 x 48 | One tile of the port's stone sea wall seen from above: the walkway on the left, battlements with a gap every 12 rows (rows 21-23 in the middle), sand, wet sand, foam and shallow water on the right (the far right is see-through so the sea shows). It repeats every 12 rows, so a column of them is one long wall | `draw-port-pieces.mjs` |
| `wall-cannon.svg` | 48 x 48 | A cannon on its carriage, to lay over a beach-wall tile, its barrel through the gap at rows 21-23, pointing right out to sea, with a pile of cannonballs | `draw-port-pieces.mjs` |
| `wall-cannon-down.svg` | 48 x 48 | The wall cannon knocked out: scorch mark, splinters, the barrel thrown askew | `draw-port-pieces.mjs` |
| `ship-deck.svg` | 160 x 48 | Side view of a deck for the rifle card (used twice, the second one mirrored). The floor is rows 24 to 33; riflemen stand with their feet on about row 30-32 | `draw-deck.mjs` |
| `sailor-rifleman.svg` | 24 x 32 | Sailor in white with a musket and bayonet, side on, facing right. Feet on row 30 | `draw-sailors.mjs` |
| `sailor-rifleman-fire.svg` | 24 x 32 | Same pose, with a flash at the muzzle | `draw-sailors.mjs` |
| `sailor-rifleman-down.svg` | 24 x 32 | The sailor fallen on the deck | `draw-sailors.mjs` |
| `cannonball.svg` | 8 x 8 | A flying cannonball | `draw-effects.mjs` |
| `splash.svg` | 16 x 16 | Water thrown up by a miss | `draw-effects.mjs` |
| `musket-flash.svg` | 12 x 12 | A musket's bang, to lay over a rifleman | `draw-effects.mjs` |

The ships are drawn in a 3/4 side view, like the characters: you see the hull's near side with its cannon
ports and a thin strip of the deck from a little above. Every side picture faces RIGHT (bow on the right). Every ship
picture (side, up and down) is 48 wide by 72 tall: the bottom 48 x 48 is the ship's own tile (the hull sits there, its
waterline foam on row 63), and the top 24 rows are the masts and sails sticking up over the tile above. A ship facing
left is the side picture mirrored by the screen (CSS `scaleX(-1)`), so each kind has three pictures: side, up and down.
The up and down pictures are the same 3/4 view end on: the ship lies along the middle column, its deck looks half as
long as from the side (`LENGTH_SQUASH` in `end-views.mjs`), its sails are seen flat on and wider (`SAIL_SPREAD`), and
each kind's hull width is `HALF_BEAM` there. The masts reach the same rows as in the side picture.

Each ship kind (its numbers are in `src/config/port.ts`) is one plan in `draw-ship-kinds.mjs`: where its stern and bow are,
the rows of its rail and waterline, its raised back deck, its rows of cannon ports, its masts and sails, and its colours.
All three of its pictures are drawn from that plan (the side one in `draw-ship-kinds.mjs`, the up and down ones in
`end-views.mjs`). Change a plan's numbers and run the script again.

`naval-canvas.mjs` holds the small shared helpers (save a picture, turn a letter grid into a picture).
`side-painter.mjs` is the 48 x 72 canvas the ships are painted on (side, up and down).
The shading and outline come from the shared `scripts/pixel-canvas.mjs`.

## How the battle uses them

`src/ui/naval/board/navalArt.ts` lists every picture's path (`shipKindArt` for the ship kinds,
and `src/ui/naval/board/tests/navalArt.test.ts` fails if one is missing). A ship's picture goes by the way it
faces (the rule is `shipViewOf` in `src/naval/shipView.ts`): facing right it shows its side picture, facing left
the same mirrored, facing up its up picture (the stern) and facing down its down picture (the bow). Where its cannons fire from still follows the way it really sails (see `src/naval/facing.ts`),
so broadsides work as before. The board draws each ship 72 px tall (at 48 px tiles), rising over the tile
above, in row order so a lower ship's masts cover the tile behind it. `src/ui/naval/naval.css` gives your
ships a teal glow and the enemy's a red one. When a ship sails, the screen glides its picture along the
course one tile at a time (`src/ui/naval/playback/ShipGlide.tsx`), turning its picture to each step's way.
The rules are in `src/naval/` and their numbers in `src/config/naval.ts` and `src/config/port.ts`; this
folder is only the art.

Every ship has a kind (`src/naval/shipKinds.ts`), and the sea board (`src/ui/naval/board/SeaBoard.tsx`)
draws each ship with `shipPicture(ship)` in `navalArt.ts`: `public/art/naval/ships/<kind>-side.svg`, `-up.svg` or `-down.svg`.
That goes for the playground too (each ship's type is picked in its setup form; new ones start as
Escorts and Skirmishers) and for a ship from an old save with no kind (its side's default kind). A port
raid's far-left column is the beach wall: every tile there is drawn with `beach-wall.svg`, the wall
cannons stand on it (`wall-cannon.svg`, no flag), and a knocked-out one is drawn as `wall-cannon-down.svg`
(`NAVAL_ART` in `navalArt.ts`; the screen remembers which tiles had a cannon, see
`src/ui/naval/board/wallCannonTiles.ts`). The playground's Port raid scenario draws the same wall, lined with a wall cannon on every row. The Info tab's Ships section and the Port panel's Shipyard show
each kind's side picture, facing right.

The sea is 23 x 14 tiles (`SEA_COLS` / `SEA_ROWS` in `src/config/naval.ts`). Its tiles are at least
48px (`--naval-min-tile` in `naval.css`) and grow to fill the page. The picked ship's panel and End turn
sit under the sea, so it has the page's whole width: on a 1500px-wide page the tiles come out about 60px,
and the 48 x 72 ship and 48 x 48 beach-wall and wall-cannon pictures show a little over 1:1 (they're pixel art, so
they stay sharp). The action popup beside the picked ship (`src/ui/naval/board/NavalActionPopup.tsx`) and
the keyboard's teal cursor (`SeaCursorOutline.tsx`) are drawn in CSS, not from this folder. Cannonballs
and splashes are sized as a share of one tile, so they stay the same size next to the ships whatever
the sea's size.

When a ship boards another, the fight on deck is a grid battle, not drawn from this folder: its
deck and mast tiles are `public/art/tiles/deck.svg` and `mast.svg` (letter grids in
`scripts/gear-art/tiles.mjs`, drawn by `scripts/draw-gear-art.mjs`), and its people are sprite
sheets in `public/art/sprites/` (the Pirate Captain's own sheet, `scripts/sprites/enemies/pirate-captain.mjs`;
your default captain's own sheet, a naval officer in white and blue, `scripts/sprites/enemies/navy-captain.mjs`;
your riflemen and sailors in navy white and blue, `navy-rifleman.mjs` and `navy-sailor.mjs`;
the pirate riflemen and deckhands, rougher, `pirate-rifleman.mjs` and `pirate-deckhand.mjs`, all in `scripts/sprites/enemies/`,
with their shared hats, belts and rows in `scripts/sprites/enemies/parts/deck-crew.mjs`).
The boarding banner over the sea (`src/ui/naval/playback/BoardingBanner.tsx`) says when a boarding starts
and how it ended.

## Swapping in your own art

Save your picture over the file with the same name in `public/art/naval/`.
Any SVG or PNG works if you keep the name (for a PNG, change the `.svg` in
`src/ui/naval/board/navalArt.ts`). Keep the same size, or at least the same shape (48 x 72 with the hull in the bottom 48 x 48 for the ships, the side
picture's bow facing right, the up picture's stern toward us and the down picture's bow toward us, 160 x 48 for the deck, 24 x 32 for the sailor), so it lines up on the screen.
Draw the player's ships with white or grey sails, because the screen colours them by side (pirate ships keep their black sails and skull).
Running `draw-naval-art.mjs` again writes over your files, so don't run it after swapping.
