# How the animation system works

This page is for whoever changes the **code** behind the moving pictures: how a character is
described as a little skeleton, how that becomes pixels on a sprite sheet, and how the game plays
those sheets on the battle board and on fight cards. It assumes you know programming but not game
art.

If you want to **swap in your own art**, start with [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md):
every picture's file name, exact size, rows, facing, folder, template and where to see it. How to
**draw** a sheet (the template marks, the pose tables in pixels, the app steps) is in
[README.md](README.md). This page links there rather than repeating them.

**The whole thing in one paragraph:** a script draws every character in code, one 48 x 48 frame at
a time, from a list of **poses** (where the hands, feet and head are). It lays the frames out in a
grid (a **sprite sheet**: one row per animation, 4 frames across) and saves a PNG, plus
`layout.json`, which says how the grid is cut. In the game, a character is a small square `div`
per **layer** (body, armor, hair, weapon) whose background is that layer's sheet. CSS slides the
sheet sideways in 4 jumps, so the square shows frame 1, 2, 3, 4 like a flip book. Stacked layers
slide together, so the armor stays on the body. The game picks the **row** (idle, walk, swing...)
from what the unit is doing.

## Add your own sprite sheet

You never touch code to swap in your own drawing. A PNG with the right name, in the right folder
(`public/art/sprites/custom/`, at the same path as the sheet), at the right size, replaces the drawn
placeholder by itself. Every name, size, row, template and folder is in
[`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md), with step-by-step examples for a hero layer, an
enemy, an effect and a ship, how to check them and the common mistakes. Section 8 below explains how
the swap works inside the code.

---

## 1. Words used on this page

| Word | Meaning here |
| --- | --- |
| **Frame** | One still picture, 48 x 48 pixels. |
| **Row** | One animation: 4 frames in a line, played left to right (`idle`, `walk`, `swing`...). |
| **Sprite sheet** | One PNG holding every row of one character or layer, in a grid. |
| **Pose** | A small object saying where the parts of the body are in one frame. |
| **Joint** | A point the body is built from: head, shoulders, hips (worked out from the pose). |
| **Layer** | One sheet in a stack: the body, armor, hair or weapon. Drawn on top of each other. |
| **Placeholder** | A sheet drawn by code. A hand-drawn **custom** sheet replaces it. |
| **Effect** | A small one-row sheet that plays on a fight card: an arrow, a Fireball, a Heal. |
| **Keyframes** | "At the start be here, at the end be there": the browser fills in everything in between. Used by CSS `@keyframes` and by JavaScript's `element.animate`. |
| **Tween** | Another word for that filling in between two keyframes. |

---

## 2. The skeleton: poses and joints

Everything starts in [`scripts/sprites/frame.mjs`](../../../scripts/sprites/frame.mjs). It holds:

- `FRAME = 48`: every frame is 48 x 48 pixels.
- `ROWS = ['idle', 'walk', 'swing', 'shoot-bow', 'shoot-gun', 'cast']`: the hero rows, top to bottom.
- `FRAMES_PER_ROW = 4`.
- `ENEMY_ROWS = ['idle', 'attack']`: the rows every enemy sheet has.
- `POSES`: for each hero row, a list of 4 poses, one per frame.

A **pose** is a plain object with only a few numbers in it. Here is frame 3 of the `swing` row:

```js
{ bob: 1, front: [35, 24], back: [21, 30], feet: [[30, 45], [19, 45]], aim: [0.95, 0.3] }
```

- `bob`: how many pixels the upper body sinks (0 or 1). Breathing and stepping use it.
- `front`: where the **front hand** is, as `[x, y]` inside the frame (x from the left, y from the top).
  The front arm is the one nearer to you.
- `back`: where the back hand is.
- `feet`: `[front foot, back foot]`, each `[x, y]`. y = 45 is the ground.
- `aim`: which way a held weapon points out of the front hand, as a direction `[dx, dy]`
  (`[1, 0]` is straight right, `[0, 1]` straight down).
- `raised` (only on the first two swing frames): the front arm is up behind the head, so it has
  to be drawn **before** the head instead of after.

The pose doesn't say where the shoulders, hips and head are. Those don't change from frame to
frame except for the bob, so `joints(pose)` works them out:

```js
joints({ bob: 1, ... })
// => { head: [24, 14], frontShoulder: [27, 25], backShoulder: [21, 25], frontHip: [26, 35], backHip: [22, 35] }
```

That's the whole skeleton: fixed shoulders and hips that sink with `bob`, and hands and feet that
the pose moves about. An arm is a line from a shoulder joint to a hand; a leg a line from a hip
joint to a foot. `bend(a, b, push)` finds a point a bit off the middle of that line for the elbow
or knee, so limbs look bent instead of straight.

### Why one shared skeleton matters

Every layer is drawn from **the same pose** for the same frame. The body draws an arm ending at
`pose.front`; the sword draws its grip at `pose.front`; the plate armor draws its gauntlet at
`pose.front`. So when the game stacks them, the sword is in the hand and the armor is on the arm,
in every frame, with no extra code. Change a hand in `POSES` and every layer follows the next time
the sheets are drawn.

### How a pose becomes pixels

Each layer is a module with a `draw` function. It gets an empty 48 x 48 `Canvas` (from
[`scripts/pixel-canvas.mjs`](../../../scripts/pixel-canvas.mjs)) and the pose, and paints on it with
a few shape helpers: `canvas.line`, `canvas.rect`, `canvas.ellipse`, `canvas.polygon`, `canvas.dots`.
A `material('#9aa3b0')` is a colour plus its lighter and darker shades and an edge colour, so shapes
come out shaded.

The plain body ([`scripts/sprites/body.mjs`](../../../scripts/sprites/body.mjs), `drawPerson`) draws
in back-to-front order, so the nearer parts cover the farther ones:

1. back leg, back arm (a little darker, since they're further away),
2. the chest box,
3. front leg,
4. the head (and the front arm **before** it if `pose.raised`),
5. the front arm (if not raised).

A weapon module draws relative to the hand. A trimmed-down version of
[`scripts/sprites/weapons/hunting-bow.mjs`](../../../scripts/sprites/weapons/hunting-bow.mjs):

```js
export const id = 'hunting-bow'
export const attackRow = 'shoot-bow'           // the row it fights with

export const draw = (canvas, pose, row, options) => {
  const [hx, hy] = pose.front                   // the front hand, from the pose
  if (row !== 'shoot-bow') {
    canvas.line([hx - 1, hy - 6], [hx + 2, hy + 8], 2.5, wood)   // carried upright
    return
  }
  // ...the bow held out, and the string drawn from each tip to pose.back (the hand pulling it)
}
```

After `draw`, the sheet script calls `canvas.outline()`, which puts a dark one-pixel line around
the figure. Effects skip that step (glows look better without one; an effect that wants an outline,
like the arrow, calls `outline()` itself).

Enemies that are shaped like a person reuse the hero poses and joints:
[`scripts/sprites/enemies/skeleton.mjs`](../../../scripts/sprites/enemies/skeleton.mjs) has
`rows = { idle: POSES.idle, attack: POSES.swing }` and draws bones between the same joints.
Enemies that aren't, like the dragon
([`scripts/sprites/enemies/dragon.mjs`](../../../scripts/sprites/enemies/dragon.mjs)), invent their
own pose fields (`wing`, `head`, `jaw`, `claw`, `fire`) and their own lists of 4 per row. The sheet
script doesn't care what is inside a pose: it just hands each one to that module's `draw`.

---

## 3. From frames to a sprite sheet

[`scripts/draw-sprite-sheets.mjs`](../../../scripts/draw-sprite-sheets.mjs) does the drawing. Run it with:

```sh
node scripts/draw-sprite-sheets.mjs            # draw every sheet, layout.json and the templates
node scripts/draw-sprite-sheets.mjs --preview  # also an animated GIF of each sheet in /tmp/sprite-preview/ (needs ImageMagick)
```

It finds every module in `scripts/sprites/armor/`, `weapons/`, `enemies/` and `effects/` by itself
(`layersIn`), so adding a file there is enough to get a new sheet. Then for each one:

- `frame(draw, pose, row)`: a fresh 48 x 48 canvas, `draw` on it, outline it.
- `sheet(rows, posesFor, draw, mirror, drawnRows)`: makes a canvas `48 * 4` wide and `48 * rows`
  tall and copies each frame into its square: row `r`, column `c` goes at
  `(c * 48, r * 48)`. Nothing is rotated or scaled: every frame is drawn on its own.
  - `mirror` flips each frame left to right. Enemies are drawn facing right in code (like the
    heroes, so they can share poses) and flipped here, so their sheet faces **left**, toward the heroes.
  - `drawnRows` leaves the other rows empty but keeps their place. A sword's sheet still has the
    `shoot-bow` and `shoot-gun` rows, just see-through, so every hero layer sheet has the same grid.
    Which rows a weapon draws comes from `weaponRows(attackRow)` in `frame.mjs`: idle, walk, cast
    and its own attack row.
- `effectSheet(effect)`: an effect is one row of `frames` squares of `size` pixels.

What gets drawn, and where it's saved in `public/art/sprites/`:

| Sheet | Drawn from | Saved as |
| --- | --- | --- |
| Troop and bandit body | `drawBody` in `scripts/sprites/body.mjs` | `body.png` |
| Hero bodies (bald, one per gender and skin) | `heroBodyDrawer(gender, skin)` in `body.mjs` | `body/<gender>-<skin>.png` |
| Hair (one per style and colour) | `hairDrawer(style, color)` in `scripts/sprites/hair.mjs`, drawn around the head joint | `hair/<style>-<color>.png` |
| Armor with helmets and hoods | each file in `scripts/sprites/armor/` | `armor/<id>.png` |
| Hero armor (no head cover) | each armor file with `forHeroes`, drawn again with `{ headCover: false }` | `hero-armor/<id>.png` |
| Weapons | each file in `scripts/sprites/weapons/` | `weapons/<id>.png` |
| Gear tiers above Copper | the same weapon and hero armor files, with `{ tier }` (only metal edges and trim change, see `scripts/sprites/tierParts.mjs`) | `weapons/tiers/<id>@<tier>.png`, `hero-armor/tiers/<id>@<tier>.png` |
| Enemies (and the ship crews) | each file in `scripts/sprites/enemies/` | `enemies/<id>.png` |
| Effects | each file in `scripts/sprites/effects/` | `effects/<id>.png` |
| Unique heroes (whole, hero rows, facing right; like Noelani, Vairess and Penelope) | each file in `scripts/sprites/unique/` (its own `poses` for any row that differs, like Noelani's two-pistol shot; Vairess, a small hovering fairy, and Penelope, with her club, have their own poses for every row) | `unique/<id>.png` |
| Unique heroes' battle sheets (whole, their own frame size and rows, facing right; Noelani on her brown horse) | a file in `scripts/sprites/unique/` that exports its own `frame` and `rows` (`noelani-mounted.mjs`, the horse in `unique/parts/brownHorse.mjs`) | `unique/noelani-mounted.png` (256 x 192: 64 x 64 frames, rows `idle`, `walk`, `shoot`) |
| Penelope's battle sheet (whole, 176 x 176 frames for her club twice her height, facing right) | `penelope-battle.mjs`: it draws her in hero coordinates through `shifted` (in `unique/parts/penelopeParts.mjs`), a view of the big canvas that moves every pixel to the bottom middle | `unique/penelope-battle.png` (704 x 880, rows `idle`, `walk`, `smash`, `bodyguard`, `cast`) |

So a hero sheet is 4 frames of 48 across and 6 rows of 48 down, an enemy sheet 2 rows, and an
enemy with an extra row 3. Every sheet's exact size is in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md),
and [README.md](README.md) section 2 has the pixel tables for every row.

At the end the script runs [`scripts/draw-sprite-templates.mjs`](../../../scripts/draw-sprite-templates.mjs)
so the templates match the new placeholders (section 8), and last
[`scripts/draw-portrait-art.mjs`](../../../scripts/draw-portrait-art.mjs), which makes each unique
hero's dialogue portrait (`public/art/portraits/<id>.png`, 96 x 144) from the sheet just drawn: the
middle 32 x 48 of the first `idle` frame, each pixel made a 3 x 3 block (nearest neighbour, so no
blur). It has to run after the sheets, so the portrait always matches the sprite. It's still its own
file, so a hand-drawn portrait can replace it later.

### layout.json: the sheets' map

The script writes [`layout.json`](layout.json). The game reads it to know how to cut the sheets,
so the numbers live in one place. The main keys:

```json
{
  "frame": 48,
  "framesPerRow": 4,
  "heroRows": ["idle", "walk", "swing", "shoot-bow", "shoot-gun", "cast"],
  "enemyRows": ["idle", "attack"],
  "enemyExtraRows": { "dragon": ["breathe"], "navy_captain": ["walk"], "...": [] },
  "hands": { "idle": [{ "front": [29, 32], "back": [19, 32] }, "..."] },
  "heads": { "idle": [[24, 13], "..."] },
  "armor": ["bandit-jerkin", "..."],
  "weapons": [{ "id": "hunting-bow", "row": "shoot-bow", "rows": ["idle", "walk", "shoot-bow", "cast"] }, "..."],
  "enemies": ["armored_skeleton", "..."],
  "effects": [{ "id": "arrow", "size": 24, "frames": 4 }, "..."],
  "bodies": ["female-brown", "..."], "hair": ["bob-black", "..."], "heroArmor": ["chain-mail", "..."],
  "tiers": ["bronze", "..."], "tieredWeapons": ["dagger", "..."], "tieredHeroArmor": ["chain-mail", "..."],
  "unique": ["noelani", "penelope", "vairess"],
  "battleSheets": { "noelani-mounted": { "frame": 64, "rows": ["idle", "walk", "shoot"] }, "penelope-battle": { "frame": 176, "rows": ["idle", "walk", "smash", "bodyguard", "cast"] } }
}
```

- `frame`, `framesPerRow`, `heroRows`, `enemyRows`: the grid.
- `enemyExtraRows`: enemy sheets taller than 2 rows, and their extra rows in order. Any key in an
  enemy module's `rows` besides `idle` and `attack` becomes one (the dragon's `breathe`, the deck
  crews' `walk`).
- `hands` and `heads`: the pose's hand spots and the head joint for every hero frame. Artists use
  `hands` to fit a weapon; the game uses `heads` to cut the round portraits (section 4).
- `weapons[].row`: the row each weapon attacks with. The fight card uses this (section 6).
- `battleSheets`: the unique heroes' battle sheets (in `unique/`), each with its own frame size and
  rows. Any module in `scripts/sprites/unique/` that exports `frame` and `rows` becomes one.
  `frameSizeOf`, `rowsOf` and `sheetSize` in `src/sprites/spriteSheets.ts` read it.
- The lists of ids: which sheets exist. `npm run check-sprites` and the tests check custom files
  and units against them.

The game side reads it in [`src/ui/art/sprites.ts`](../../../src/ui/art/sprites.ts)
(`SPRITE_LAYOUT`), and its shape is the `SpriteLayout` type in
[`src/sprites/spriteSheets.ts`](../../../src/sprites/spriteSheets.ts).

---

## 4. Stacking layers into one unit

[`src/sprites/unitSprites.ts`](../../../src/sprites/unitSprites.ts) decides **which sheets** draw a
battle unit. It returns a list of layers, bottom first, each a `{ kind, id }`:

```ts
// A hero with a teal bob, tan skin, Sapphire plate armor and a hunting bow (spriteLayersFor / heroLayers):
[
  { kind: 'body', id: 'female-tan' },               // body/female-tan.png
  { kind: 'heroArmor', id: 'plate-armor@sapphire' }, // hero-armor/tiers/plate-armor@sapphire.png
  { kind: 'hair', id: 'bob-teal' },                 // hair/bob-teal.png
  { kind: 'weapons', id: 'hunting-bow' },           // weapons/hunting-bow.png
]

// A garrison guard (outfitLayers):  body.png, armor/plate-armor.png, weapons/short-sword.png
// A skeleton (hasOwnSheet):         enemies/skeleton.png, one layer only
```

- **Heroes** get four layers: body, open-faced armor, hair, weapon (`heroLayers`). Hair goes over
  the armor so long hair hangs over the back. A missing armor or weapon is just left out.
- **Troops and bandits** get three: the plain `body.png`, helmeted armor, weapon (`outfitLayers`).
- **Enemies**, and everyone on a ship's deck but the heroes, are one whole sheet (`hasOwnSheet`).
- `adventurerLayers` and `portraitLayers` give the same stack for screens outside battle, so a hero
  looks the same in the inn, the barracks and in battle.
- **Unique heroes** (like Noelani) are one whole sheet of their own: `unique/noelani.png` everywhere
  outside battle, and in battle the `battleSheet` their config names, if any (`battleLayersOf`):
  Noelani rides a brown horse, `unique/noelani-mounted.png`. Her round portrait in the battle's unit
  info still uses her standing sheet (`unitPortraitLayers`), so it shows her face.
  Vairess has no battle sheet, so `unique/vairess.png` is used in battle too. Penelope fights in
  `unique/penelope-battle.png` (176 x 176 frames, room for her club twice her height).

Which file a layer uses is [`src/sprites/sheetUrls.ts`](../../../src/sprites/sheetUrls.ts):
`placeholderSheetUrl('heroArmor', 'plate-armor')` is `/art/sprites/hero-armor/plate-armor.png`,
and `spriteSheetUrl` returns the custom one under `/art/sprites/custom/` instead when that file
exists (section 8).

The stack is drawn by [`src/ui/battle/units/SpriteFigure.tsx`](../../../src/ui/battle/units/SpriteFigure.tsx):

```html
<div class="gear-figure sprite-figure">             <!-- a square box -->
  <div class="sprite-layer" style="background-image: url(body/female-tan.png); ..."></div>
  <div class="sprite-layer" style="background-image: url(hero-armor/...png); ..."></div>
  <div class="sprite-layer" style="background-image: url(hair/bob-teal.png); ..."></div>
  <div class="sprite-layer" style="background-image: url(weapons/hunting-bow.png); ..."></div>
</div>
```

Every `.sprite-layer` is `position: absolute; inset: 0` (in
[`src/ui/shared/sprites.css`](../../../src/ui/shared/sprites.css)), so they sit exactly on top of
each other, in list order.

A sheet with **bigger frames** than a hero's (a battle sheet like Noelani's 64 x 64 frames on her
horse) gets a bigger layer: `frameScaleOf` says how many times bigger than 48 its frame is (4/3 for
64), and `oversizeBox` places the layer that much bigger, stood on the same spot as a hero frame
(the bottom middle): `left: -16.667%; top: -33.333%; width: 133.333%; height: 133.333%`. So her
pixels are the same size as everyone's, her hooves stand where a hero's feet would, and the horse
spills over the tiles beside and above hers (on the board, and up out of the fighter's box on a
fight card). The Info pages pass `fit`, which squeezes it into the box instead, so it doesn't cover
the next cell. Empty pixels in a sheet are see-through, so the layers below show
through. `image-rendering: pixelated` keeps the pixels sharp when the box is bigger than 48 pixels.

The figure's React `key` names every layer (`figureKey`). When any layer changes (other armor, a
new hair colour) the whole stack is rebuilt, so all the layers start their animation together
instead of the new one playing out of step.

A hero's **round portrait** ([`src/sprites/heroPortrait.ts`](../../../src/sprites/heroPortrait.ts),
drawn by [`src/ui/shared/HeroPortrait.tsx`](../../../src/ui/shared/HeroPortrait.tsx)) is the same
stack without the weapon, frozen on the first idle frame (`animation: none`), drawn bigger than the
circle and slid so a 30 x 30 square round `heads.idle[0]` shows.

---

## 5. Playing a row: the clock, the frame, the flip book

The game never draws pixels at run time. It only moves a background picture behind a window.

### Showing one row

In `SpriteFigure.tsx`, `sheetCut` sets two things on each layer:

- `background-size: 400% <rows * 100>%`: the sheet is drawn 4 boxes wide and as many boxes tall as
  it has rows, so **one frame fills the box exactly**, whatever size the box is on screen.
- `background-position-y`: which row is in view, from `rowPositionY(rowIndex, rowCount)`. With CSS
  percentages, `0%` lines up the top row and `100%` the bottom one, so row `i` of `n` is at
  `i / (n - 1) * 100%`. On a 6-row hero sheet, `walk` (row 1) is at 20% and `cast` (row 5) at 100%.

The row list comes from `rowsOf(layout, kind, id)` in `spriteSheets.ts`: `heroRows` for every
hero-style layer, `enemyRows` plus that enemy's `enemyExtraRows` for an enemy. A row the sheet
doesn't have (an enemy asked to `walk`) falls back to its first row, `idle`.

### Stepping through the frames

The frames are played by one CSS animation in `src/ui/shared/sprites.css`:

```css
.sprite-layer {
  animation-name: sprite-frames;
  animation-timing-function: steps(4, jump-none);
  animation-fill-mode: forwards;
}
@keyframes sprite-frames {
  from { background-position-x: 0%; }
  to   { background-position-x: 100%; }
}
```

- The keyframes slide the sheet from the first column (`0%`) to the last (`100%`).
- `steps(4, jump-none)` makes it **jump** instead of slide: it stops at exactly 4 places, both
  ends included: 0%, 33.3%, 66.7%, 100%. Those are columns 1, 2, 3, 4. That's the flip book.
- `SpriteFigure` sets the length and the repeats per layer (`animationStyle`):
  - looping rows (idle, walk): `SPRITE_LOOP_MS = 800` ms per loop (`src/config/screenTimings.ts`), repeating forever, so each frame shows
    for 200 ms (5 frames a second);
  - `once` (an attack on a fight card): one play over `durationMs`, and `fill-mode: forwards`
    keeps the last frame showing when it ends.
- With the computer's "reduce motion" setting on, `.sprite-layer` has `animation: none`: the
  first frame stands still.

Since every layer in a stack has the same row, length and start, they step together.

[`spriteSheets.ts`](../../../src/sprites/spriteSheets.ts) also has `frameStyle`, the same idea in
pixels for code that wants one exact frame: `frameStyle(layout, 'body', 'walk', 2, 3)` gives
`backgroundPosition: '-288px -144px'` (column 2 and row 1, at 3x size). Its frame number wraps, so
a caller can count up forever (`-1` is the last frame).

### Facing and flipping

Every sheet faces one way: hero-style layers face **right**, enemy sheets **left**. Units turn on the
board, so the game mirrors the picture when needed:

- The rules keep `facing` (`'left'` or `'right'`) on each battle unit
  ([`src/battle/board/facing.ts`](../../../src/battle/board/facing.ts)): the party starts facing
  right, enemies left; a walk turns a unit the way it went across the board; an attack or spell
  turns it toward its target. Carts and gate doors never turn.
- `isDrawnFacingRight` (in `unitSprites.ts`) says which way the picture is drawn.
- `isFlipped` in [`src/ui/battle/board/unitLook.ts`](../../../src/ui/battle/board/unitLook.ts) is
  true when the two differ, and adds the `unit-flipped` class.
- [`src/ui/battle/board/board.css`](../../../src/ui/battle/board/board.css): every unit is drawn
  `scale(1.35)` from the bottom middle (feet on its tile, head poking into the tile above), and a
  flipped one `scale(-1.35, 1.35)`: the minus mirrors it left to right. Only the sprite flips, not
  its HP bars.

On a fight card the rule is fixed instead: the one acting is on the left looking right, everyone
it affects on the right looking left. `facesWrongWay` in
[`src/ui/battle/fightCard/fightCardLook.ts`](../../../src/ui/battle/fightCard/fightCardLook.ts)
adds `fighter-mirrored` (`transform: scaleX(-1)`) to anyone drawn the other way.

---

## 6. Which animation plays when

### On the board

[`src/ui/battle/board/UnitOnBoard.tsx`](../../../src/ui/battle/board/UnitOnBoard.tsx) passes one
row to `UnitSprite`, picked by `standingRowFor` in
[`src/sprites/attackRows.ts`](../../../src/sprites/attackRows.ts):

- `walk` for the adventurer you've picked to move, while they move (`playsWalk` in
  [`src/ui/battle/controls/walkSteps.ts`](../../../src/ui/battle/controls/walkSteps.ts)), and for an
  enemy while its walk plays back on the enemy turn;
- `bodyguard` (`GUARD_ROW`) for Penelope while she guards an ally (a row of her battle sheet);
- `idle` for everyone else.

All of them loop. The unit's position moves a tile at a time, every `STEP_MS` (130 ms), along its path;
the walk row loops on top of that. The enemy turn is worked out all at once by the rules and then
replayed one enemy at a time ([`src/ui/battle/board/playback.ts`](../../../src/ui/battle/board/playback.ts)):
walk, then the attack preview (its range tinted red, then its tile and its target's tile flashing,
timed by `PREVIEW_*` in [`src/config/attackPreview.ts`](../../../src/config/attackPreview.ts); these
tint tiles, they don't change the sprite), then its fight card.

Enemy sheets have no `walk` row, so they stay on `idle` while they walk, except the deck crews
(`navy_captain`, `navy_rifleman`, `navy_sailor`, `pirate_rifleman`, `pirate_deckhand`), whose sheets
have a 3rd `walk` row.

[`src/ui/battle/units/UnitSprite.tsx`](../../../src/ui/battle/units/UnitSprite.tsx) is the switch:
a cart or door is a still picture, anyone with layers goes to `SpriteFigure`, and an enemy with no
sheet yet falls back to an old still picture.

### On a fight card

Every attack, spell and ability opens a fight card
([`src/ui/battle/fightCard/FightCard.tsx`](../../../src/ui/battle/fightCard/FightCard.tsx), built on
[`FightStage.tsx`](../../../src/ui/battle/fightCard/FightStage.tsx)). The one acting plays an
**attack row once**; everyone else on the card stands in `idle`.

The row comes from `attackRowFor(unit, action, weaponRows)` in
[`src/sprites/attackRows.ts`](../../../src/sprites/attackRows.ts), via `actingRow` in `fightCardLook.ts`:

| Who | Doing what | Row |
| --- | --- | --- |
| Enemy (own sheet) | anything | `attack` |
| Enemy (own sheet) | a move in `ENEMY_MOVE_ROWS` | that move's row (the dragon's `breathes fire` plays `breathe`) |
| Hero, troop, bandit | a scene action starting with `casts` (spells and miracles) | `cast` |
| Hero, troop, bandit | a normal attack | their weapon's `row` from `layout.json` (`hunting-bow` plays `shoot-bow`, `musket` plays `shoot-gun`, `oak-staff` plays `cast`) |
| Hero, troop, bandit | a normal attack with no weapon, or one that names no row | `swing` |
| Unique hero with a battle sheet (Noelani on her horse, Penelope) | a normal attack | the sheet's `attackRow` from `src/config/uniqueHeroes.ts` (Noelani's `shoot`: the horse rears, turns a little left, she fires; Penelope's `smash`: her windup smash) |
| Unique hero with no battle sheet | a normal attack | `shoot-gun` (Vairess, the only one now, draws her punch in it, and in `swing` and `shoot-bow` too) |

A tiered weapon (`hunting-bow@gold`) plays the same row as its plain one.

### The jump

The timings are in [`src/config/battleTimings.ts`](../../../src/config/battleTimings.ts) (`JUMP_MS` is worked out in
[`src/ui/battle/fightCard/fightTimings.ts`](../../../src/ui/battle/fightCard/fightTimings.ts))
(milliseconds at normal speed):

- `JUMP_AT_MS = 350`: the attacker reaches the top of its hop. The hit "lands" here: the damage
  numbers show and the effect starts.
- `JUMP_MS = 700`: the whole hop, up and back.
- `SCENE_MS = 1400`: how long a card without a parry stays up.

The hop is a CSS animation in [`src/ui/battle/fightCard/fightCard.css`](../../../src/ui/battle/fightCard/fightCard.css):

```css
.fighter-attacker { animation: fight-jump var(--jump-time, 0.7s) ease-in-out 1; }
@keyframes fight-jump {
  0%   { transform: translate(0, 0); }
  50%  { transform: translate(35%, -22%); }   /* forward and up: the top of the hop */
  100% { transform: translate(0, 0); }
}
```

`FightStage` sets `--jump-time` (a CSS variable) to `JUMP_MS` times the **fight speed** setting
(`FIGHT_SPEED_TIME` in [`src/ui/settings/settings.tsx`](../../../src/ui/settings/settings.tsx):
slow 1.5, normal 1, fast 0.5; read with `useFightTime()`). The attack row plays once over that same
time, so a musket shot's 4 `shoot-gun` frames show for 175 ms each and the kick-back frame comes as
the hop lands. A caster who casts on themselves doesn't hop (`fighter-in-place`).

On a parry (`ParryCard`), the attacker jumps in again for every arrow: the stage gets a new
`actorKey` each beat, and a new React key draws the attacker afresh, so its hop and attack row start
over. Each parried arrow raises a shield in front of the defender
([`ShieldBlock.tsx`](../../../src/ui/battle/fightCard/ShieldBlock.tsx)), restarted the same way.

### The great hammer's smash

The great hammer doesn't hop. Its windup, held beat, slam and recovery come from
[`src/config/hammerSmash.ts`](../../../src/config/hammerSmash.ts) (`SMASH_TIMING`, `SMASH_POSE`,
`SMASH_SHAKE`), so they can't be fixed CSS. [`hammerSmash.ts`](../../../src/ui/battle/fightCard/hammerSmash.ts)
works out keyframes as plain objects (easy to test), and
[`useHammerSmash.ts`](../../../src/ui/battle/fightCard/useHammerSmash.ts) plays them with
`element.animate` (the JavaScript twin of a CSS `@keyframes`):

- the fighter's body leans back, holds, lunges and steps back (`smashBodyKeyframes`),
- each sprite layer's `background-position-x` jumps to column 1, 2, 3, 4 at the beats' times
  (`smashFrameKeyframes`, with `step-end` easing so it jumps), holding frame 2 at the top,
- the stage shakes at the impact (`shakeKeyframes`).

The usual CSS frame animation is switched off for it (`.fighter-smash .sprite-layer { animation: none; }`).
Penelope's battle sheet's `smash` row (her spiked club) is drawn for these same four beats: frame 1
the windup, frame 2 held at the top, frame 3 the drop, frame 4 the impact.
`hitAtMsFor` makes the damage numbers and the effect wait for the impact instead of `JUMP_AT_MS`.

### Bodyguard's leap

When Penelope takes a hit for the ally she guards (Bodyguard, see `src/uniqueHeroes/combat/guardLinks.ts`), the
hit's scene result carries `guardedFor`. The card then draws the ally behind her on the right (a
`fighter-bystander`: effects skip it), and Penelope plays `fight-guard-leap` from
[`fightCard.css`](../../../src/ui/battle/fightCard/fightCard.css): a quick arc from the ally's spot to
in front of them, landing before the attacker's jump reaches its top. On the board, her chain to the ally is
an SVG layer drawn over the units (`GuardChains.tsx`, `chain-pulse` and `chain-snap-*` in `guardChains.css`).

### Effects on the card

The arrow, bullet, Fireball, slash or Heal that plays over the card is decided by the rules and
played by the screen:

1. [`src/config/effects.ts`](../../../src/config/effects.ts) lists every effect's `motion` (`travel`
   flies from the one acting to each target, `return` flies the other way, `beam` is stretched
   across, `land` plays on each target, `self` on the one acting), its `ms`, and an optional
   `launch` (the musket's muzzle flash), `burst` (Fireball's explosion) and `arc` (lobbed). It also
   says which effect each weapon (`WEAPON_EFFECTS`), enemy (`ENEMY_ATTACK_EFFECTS`), spell
   (`SPELL_EFFECTS`), ability (`ABILITY_EFFECTS`) and Fae talent of Vairess's (`FAE_TALENT_EFFECTS`:
   `fairydust`, `sparkleshield`, `blink`, `faeTrick`, each sheet named by its talent's id) uses;
   anything else slashes (`DEFAULT_ATTACK_EFFECT`).
2. `planSceneEffect` in [`src/battle/scenes/sceneEffects.ts`](../../../src/battle/scenes/sceneEffects.ts)
   turns a scene into a timed plan: which effect, starting at the hit (`JUMP_AT_MS`, or the smash's
   impact), when it arrives, when the burst plays. Pure, no React.
3. [`src/ui/battle/effects/SceneEffect.tsx`](../../../src/ui/battle/effects/SceneEffect.tsx) lays a
   see-through layer over the card, measures where `.fighter-attacker` and the `.fighter-defender`s
   stand ([`effectSpots.ts`](../../../src/ui/battle/effects/effectSpots.ts)), and makes one small
   box per sprite to play ([`effectPlays.ts`](../../../src/ui/battle/effects/effectPlays.ts)).
4. Each box gets two `element.animate` animations from
   [`effectKeyframes.ts`](../../../src/ui/battle/effects/effectKeyframes.ts):
   - `moveFrames`: moves it along its path (turned to point at the target, over a high middle point
     when lobbed, on past and fading for a dodged shot, or stretched across for a beam);
   - `flipFrames` with `steps(frames, end)`: slides its one-row sheet one frame per step. Flying
     effects loop every `FLYING_FRAME_MS` (80 ms) per frame for as long as they fly; on-the-spot
     ones play their frames once over their `ms`.

All effect times are multiplied by the fight speed setting, and nothing plays with "reduce motion" on.

### Ships at sea

Ships aren't sprite sheets (they're still pictures from `scripts/naval/`, see its README), but they
move the same way: [`src/ui/naval/playback/ShipGlide.tsx`](../../../src/ui/naval/playback/ShipGlide.tsx)
reads a clock every animation frame (`useElapsed` in `useNavalClock.ts`), asks
[`glidePath.ts`](../../../src/ui/naval/playback/glidePath.ts) where the ship is (a tile position with
fractions, like x 6.5) and which way it faces, and places it there. One tile takes `SAIL_MS_PER_TILE`
(180 ms, [`src/config/naval.ts`](../../../src/config/naval.ts)) times the fight speed setting.

---

## 7. The numbers in one place

| Number | Value | Where | What it does |
| --- | --- | --- | --- |
| `FRAME` | 48 | `scripts/sprites/frame.mjs` (and `frame` in `layout.json`) | Frame width and height in pixels. |
| `FRAMES_PER_ROW` | 4 | `scripts/sprites/frame.mjs` (`framesPerRow`) | Frames in every row. The CSS `steps(4, ...)` matches it. |
| `SPRITE_LOOP_MS` | 800 | `src/config/screenTimings.ts` | One loop of a looping row (idle, walk). |
| `STEP_MS` | 130 | `src/config/battleTimings.ts` | Time per tile when walking on the board. |
| `JUMP_AT_MS`, `JUMP_MS`, `SCENE_MS` | 350, 700, 1400 | `src/config/battleTimings.ts` (`JUMP_MS` in `src/ui/battle/fightCard/fightTimings.ts`) | The fight card's hop and how long it stays. |
| `FIGHT_SPEED_TIME` | 1.5 / 1 / 0.5 | `src/ui/settings/settings.tsx` | Multiplies every fight card, effect and ship glide time. |
| `SMASH_TIMING`, `SMASH_POSE`, `SMASH_SHAKE` | | `src/config/hammerSmash.ts` | The great hammer's smash. |
| `EFFECTS[...].ms`, `FLYING_FRAME_MS`, `ARC_HEIGHT`, `DODGE_OVERSHOOT` | | `src/config/effects.ts` | Effect lengths, flying frame speed, lob height, how far a miss flies on. |
| `PREVIEW_RANGE_MS`, `PREVIEW_FLASH_*` | 500, 3 flashes of 120 on / 100 off | `src/config/attackPreview.ts` | The enemy attack preview on the board. |
| `SAIL_MS_PER_TILE` | 180 | `src/config/naval.ts` | A ship's glide per tile. |
| `scale(1.35)` | | `src/ui/battle/board/board.css` | How much bigger than its tile a unit is drawn. |
| battle sheet `frame` | 64 | `scripts/sprites/unique/noelani-mounted.mjs` (`battleSheets` in `layout.json`) | Noelani's mounted frame size; drawn 64/48 = 4/3 times a hero frame (`frameScaleOf`). |
| battle sheet `frame` | 176 | `scripts/sprites/unique/penelope-battle.mjs` | Penelope's frame size, room for her club; drawn 176/48 (about 3.7) times a hero frame. |
| `BATTLE_CLUB`, `STANDING_CLUB` | 80 long / 40 long | `scripts/sprites/unique/parts/penelopeLook.mjs` | How big Penelope's club is drawn on each of her sheets (length, grip, handle, widths, spikes). |

`FRAME`, `FRAMES_PER_ROW`, `ROWS` and `POSES` are baked into every drawn sheet and every custom
sheet. Changing them means redrawing everything and updating [README.md](README.md) and
[`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md).

---

## 8. Templates and hand-drawn sheets

**Placeholders** are the sheets the script draws (section 3). **Custom** sheets are drawn by hand
and saved at the same path under `public/art/sprites/custom/`, for example
`custom/enemies/lich.png` replaces `enemies/lich.png`.

How a custom sheet wins, with no code change:

1. [`src/ui/art/sprites.ts`](../../../src/ui/art/sprites.ts) uses Vite's `import.meta.glob` to list
   every PNG under `public/art/sprites/custom/` **when the site is built** (`CUSTOM_SHEETS`). So a
   new file shows up after the next build or dev-server reload.
2. `spriteSheetUrl(kind, id, customFiles)` in `src/sprites/sheetUrls.ts` returns the custom path if
   it's in that list, otherwise the placeholder's. Every layer and effect goes through it.

Because the game cuts a sheet using `layout.json`, a custom sheet must have exactly the same grid as
its placeholder. **`npm run check-sprites`** ([`scripts/check-custom-sprites.mjs`](../../../scripts/check-custom-sprites.mjs),
rules in [`scripts/custom-sprites/checkSheet.mjs`](../../../scripts/custom-sprites/checkSheet.mjs))
looks at every PNG in `custom/` and says `OK`, or `WRONG` with why: not a PNG, a name that's in no
`layout.json` list, the wrong size (it says the size it should be), or saved with no transparency. It
also checks the hand-drawn screen backgrounds in `public/art/backgrounds/custom/` (rules in
[`checkBackground.mjs`](../../../scripts/custom-sprites/checkBackground.mjs)) and dialogue portraits in
`public/art/portraits/custom/` (rules in [`portraitRules.mjs`](../../../scripts/portraits/portraitRules.mjs)).
It exits with an error if anything is wrong.

**Templates** in [`templates/`](templates/) are drawn by
[`scripts/draw-sprite-templates.mjs`](../../../scripts/draw-sprite-templates.mjs), from `layout.json`
and the same poses: the guide marks (hands, feet, body outline, ground line, frame edges) come from
[`scripts/sprite-templates/templates.mjs`](../../../scripts/sprite-templates/templates.mjs), the big
labelled guides from [`guides.mjs`](../../../scripts/sprite-templates/guides.mjs), and the
one-per-sheet templates (with the placeholder faint underneath) from
[`sheetTemplates.mjs`](../../../scripts/sprite-templates/sheetTemplates.mjs). `draw-sprite-sheets.mjs`
runs it at the end, so the templates always match. A test fails if a sheet has no template of the
right size.

To watch everything move, open the Info tab's **Animations** page
([`src/ui/info/AnimationsPage.tsx`](../../../src/ui/info/AnimationsPage.tsx), list from
[`src/sprites/animationCatalog.ts`](../../../src/sprites/animationCatalog.ts)): every body, hair,
armor, unique hero (and her battle sheet), weapon, enemy and effect, playing each of its rows,
custom sheets included.

---

## 9. Walkthrough: add a new animation row

### A new row for an enemy (a special move or a walk)

Say the giant spider should get a `web` row for a special move.

1. In its module, `scripts/sprites/enemies/giant-spider.mjs`, add the row to `rows` with 4 poses:
   `export const rows = { idle: ..., attack: ..., web: [pose1, pose2, pose3, pose4] }`. Its `draw`
   gets these poses, so add whatever fields it needs to them.
2. Run `node scripts/draw-sprite-sheets.mjs`. The sheet grows by one row (192 x 144),
   `layout.json` gets `"enemyExtraRows": { "giant_spider": ["web"], ... }`, and its template in
   `templates/enemies/` gets the new row too.
3. Tell the fight card when to play it: in `src/sprites/attackRows.ts`, add the scene's action
   words for that move to `ENEMY_MOVE_ROWS`, like the dragon's `[BREATH_ACTION]: 'breathe'`. (A row
   named `walk` needs no step here: the board already asks for `walk` while a unit walks.)
4. Add a test in `src/sprites/tests/attackRows.test.ts` first, then the line (TDD).
5. Update [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md) (its sheet table and rows) and [README.md](README.md) section 2. Any hand-drawn
   `custom/enemies/giant_spider.png` is now one row short: `npm run check-sprites` says so.
6. `npm test`, `npm run lint`, `npm run build`. Commit the sheets, `layout.json` and the templates.

### A new row for heroes, troops and bandits

Every hero-style layer shares one grid, so a new hero row touches every layer sheet.

1. In `scripts/sprites/frame.mjs`, add the name to the end of `ROWS` (rows above keep their place)
   and add its 4 poses to `POSES`. The body, hair and armor draw from poses, so they get the row
   with no more work. Weapons only draw `weaponRows(attackRow)`: idle, walk, cast and their own
   attack row. If weapons should show in the new row, add it there; if it's a new attack row, set
   `export const attackRow = '<row>'` in the weapons that use it.
2. Run `node scripts/draw-sprite-sheets.mjs`. Every hero sheet grows a row, `heroRows`, `hands`,
   `heads` and `weapons[].rows` in `layout.json` update, and the templates redraw.
3. Play it: a weapon's attack row is picked up through `layout.json` (`attackRowFor`). For any other
   moment, pass `row="<row>"` to `UnitSprite` (or `SpriteFigure`) where it should play, with
   `once` for a one-off.
4. Update [README.md](README.md) sections 2 and 4 (the row table and the pose tables) and
   [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md) (the rows, the sheet sizes and the common mistakes). Every custom hero sheet is now the wrong height: `npm run check-sprites`
   lists them.
5. `npm test`, `npm run lint`, `npm run build`, and commit sheets, `layout.json` and templates.

---

## 10. Walkthrough: add a new enemy sheet

Say there's a new enemy kind `bone_archer`.

1. **The enemy itself** goes in `src/config/enemies.ts` (`ENEMIES`), with its kind id
   `bone_archer`. The sprite sheet's id must be that same kind id, with underscores.
2. **Its drawing:** copy a similar file in `scripts/sprites/enemies/` to `bone-archer.mjs` (file
   names use dashes; the `id` inside uses the kind's underscores):

   ```js
   import { joints, material, POSES } from '../frame.mjs'

   export const id = 'bone_archer'
   // A person-shaped enemy can borrow the hero poses: idle, and the bow's draw-and-release for its attack.
   export const rows = { idle: POSES.idle, attack: POSES['shoot-bow'] }

   // Draw it facing RIGHT. The sheet script mirrors it so it faces left, toward the heroes.
   export const draw = (canvas, pose, row) => {
     const j = joints(pose)
     // ...bones from j.backShoulder to pose.back, the skull at j.head, a bow at pose.front...
   }
   ```

   Stand it on the ground line (feet at y = 45) and keep it inside the 48 x 48 frame. A creature
   that isn't person-shaped can make up its own pose fields, like the dragon.
3. Run `node scripts/draw-sprite-sheets.mjs`. Out come `public/art/sprites/enemies/bone_archer.png`,
   its id in `layout.json`'s `enemies` list, and `templates/enemies/bone_archer.png`.
4. **Its effect:** add `bone_archer: 'arrow'` to `ENEMY_ATTACK_EFFECTS` in `src/config/effects.ts`
   (left out, it slashes).
5. **Its still picture** (encyclopedia, fallbacks) is separate: add it to
   `scripts/draw-enemy-art.mjs`. `src/ui/art/tests/art.test.ts` fails without one.
6. Run `npm test`. [`src/ui/battle/units/tests/everyUnitHasASprite.test.tsx`](../../../src/ui/battle/units/tests/everyUnitHasASprite.test.tsx)
   builds every kind of battle with every enemy from the config and fails if one isn't drawn from a
   sheet that exists, is in `layout.json` and has the rows it plays.
7. Add the name to the enemy names list in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md), so an artist knows it's there.
8. Watch it on the Info tab's Animations page, or with `--preview`.

To swap the placeholder for a hand-drawn one later: draw over `templates/enemies/bone_archer.png`,
save it as `public/art/sprites/custom/enemies/bone_archer.png`, run `npm run check-sprites`, and
rebuild. No code changes.
