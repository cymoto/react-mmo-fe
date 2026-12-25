# Naval art scripts

These scripts draw the naval battle pictures by code into `public/art/naval/`.
Each picture is an SVG made of 1 x 1 pixel squares, so it stays sharp at any size.

## Run

```
node scripts/naval/draw-naval-art.mjs                                   # draws every picture
python3 scripts/naval/preview-naval-art.py naval-preview.png            # optional: one PNG of them all, 6x bigger
```

## The pictures

| File | Size (pixels) | What it is | Drawn by |
| --- | --- | --- | --- |
| `ship-up.svg`, `ship-down.svg`, `ship-left.svg`, `ship-right.svg` | 48 x 48 | The warship seen from above, bow pointing the way it sails, 4 cannons per side, white sails (the screen tints them by side) | `draw-ships.mjs` |
| `ship-deck.svg` | 160 x 48 | Side view of a deck for the rifle card (used twice, the second one mirrored). The floor is rows 24 to 33; riflemen stand with their feet on about row 30-32 | `draw-deck.mjs` |
| `sailor-rifleman.svg` | 24 x 32 | Sailor in white with a musket and bayonet, side on, facing right. Feet on row 30 | `draw-sailors.mjs` |
| `sailor-rifleman-fire.svg` | 24 x 32 | Same pose, with a flash at the muzzle | `draw-sailors.mjs` |
| `sailor-rifleman-down.svg` | 24 x 32 | The sailor fallen on the deck | `draw-sailors.mjs` |
| `cannonball.svg` | 8 x 8 | A flying cannonball | `draw-effects.mjs` |
| `splash.svg` | 16 x 16 | Water thrown up by a miss | `draw-effects.mjs` |
| `musket-flash.svg` | 12 x 12 | A musket's bang, to lay over a rifleman | `draw-effects.mjs` |

`naval-canvas.mjs` holds the small shared helpers (save a picture, turn a letter grid into a picture).
The shading and outline come from the shared `scripts/pixel-canvas.mjs`.

## How the battle uses them

`src/ui/naval/navalArt.ts` lists every picture's path. A ship is shown with the picture for
the way it last sailed (it can't turn without moving, so after a curved course it faces the
last step it took; see `src/naval/facing.ts`). `src/ui/naval/naval.css` gives your ships a
teal glow and the enemy's a red one. The rules are in `src/naval/` and their numbers in
`src/config/naval.ts` and `src/config/port.ts`; this folder is only the art.

Every ship has a kind (`src/naval/shipKinds.ts`), and `shipKindArt(kind, facing)` in `navalArt.ts`
gives the port's sea battles a picture per kind: `public/art/naval/ships/<kind>-<facing>.svg`.
A port raid's far-left column is the beach wall (`beach-wall.svg`) with wall cannons on it
(`wall-cannon.svg`, `PORT_RAID_ART` in `navalArt.ts`). The playground still draws every ship
with the plain `ship-<facing>.svg`.

## Swapping in your own art

Save your picture over the file with the same name in `public/art/naval/`.
Any SVG or PNG works if you keep the name (for a PNG, change the `.svg` in
`src/ui/naval/navalArt.ts`). Keep the same size, or at least the same shape (a square for the
ships, 160 x 48 for the deck, 24 x 32 for the sailor), so it lines up on the screen.
Draw the ships with white or grey sails, because the screen colours them by side.
Running `draw-naval-art.mjs` again writes over your files, so don't run it after swapping.
