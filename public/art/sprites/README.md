# Sprite sheets

The sheets in this folder are placeholders drawn by `scripts/draw-sprite-sheets.mjs`.
To use your own, drop a PNG into `custom/` at the same path. It wins over the placeholder.

## Overriding a sheet

1. Draw the sheet (see the grid below).
2. Save it under `custom/` with the same path and name as the placeholder:
   - `custom/body.png` replaces `body.png`
   - `custom/armor/plate-armor.png` replaces `armor/plate-armor.png`
   - `custom/weapons/short-sword.png` replaces `weapons/short-sword.png`
   - `custom/enemies/skeleton.png` replaces `enemies/skeleton.png`
3. Run `npm run check-sprites`. It checks every file's name and size and says what's wrong.
4. Push. The game picks up new files when it's rebuilt (the live site rebuilds on push; `npm run dev` on reload).

Nothing else needs editing. Delete the custom file to go back to the placeholder.
The names that exist are listed in `layout.json` (`armor`, `weapons`, `enemies`).

## Layers

A hero is three sheets stacked, bottom to top: **body**, **armor**, **weapon**.
Draw each layer on its own, in the same poses, so they line up when stacked.
Enemy sheets are whole: one sheet per enemy, nothing stacked on top.

## The grid

- Each frame is **48 x 48** pixels, **4 frames** per row.
- Each row is one animation, played left to right and looped.
- Transparent background (nothing behind the character).
- Heroes face **right**. Enemy sheets face **left** (toward the heroes).

Hero sheets (body, armor, weapons) are 192 x 240, five rows:

| Row | Name  | Shows                     |
| --- | ----- | ------------------------- |
| 1   | idle  | standing, breathing |
| 2   | walk  | walking             |
| 3   | swing | a melee swing       |
| 4   | shoot | aiming and shooting |
| 5   | cast  | casting a spell     |

Each weapon says which row is its attack in `layout.json` (`weapons`, `row`).

Enemy sheets are 192 x 96, two rows:

| Row | Name   | Shows     |
| --- | ------ | --------- |
| 1   | idle   | standing  |
| 2   | attack | attacking |

## Lining up weapons

`layout.json` has `"hands"`: for each hero row and frame, the pixel (x, y) of the
`front` and `back` hand inside that 48 x 48 frame (0, 0 is the top left).
Draw the weapon's grip on the front hand so it sits in the body's hand when stacked.
