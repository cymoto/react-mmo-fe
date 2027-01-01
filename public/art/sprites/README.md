# Sprite sheets: how to draw your own

Every picture of a hero or enemy in battle comes from a **sprite sheet** in this folder.
The ones here now are placeholders drawn by code. You can replace any of them with your own
drawing, and you never have to touch the code to do it.

**Start with [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md).** It lists every picture the game
shows, sprite sheets and still pictures alike: every file name, its exact size, its rows, which way
it faces, where to put yours, which template to start from, how to check it, and the common
mistakes. This page is how to **draw** a sheet: the rows, the template marks, where the head, hands
and feet go in every frame, and the buttons to press in your app.

**The short version:**

1. Open the sheet's template from [`templates/`](templates/) in a pixel art app (same path as the
   sheet, like `templates/enemies/lich.png` for `enemies/lich.png`).
2. Draw on a new layer on top of it, in the same poses.
3. Delete the template layer and export a PNG at the exact size.
4. Save it as `public/art/sprites/custom/<same path as the sheet>`, like
   `custom/enemies/lich.png` (every name and size is in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md)).
5. Run `npm run check-sprites`. Fix anything it says is WRONG.
6. Commit and push. The live site rebuilds and uses your sheet.

---

## 1. What a sprite sheet is

A sprite sheet is **one PNG picture that holds every frame of a character's animations**,
laid out in a grid like a comic strip.

- Each **row** is one animation (standing, walking, swinging...).
- Each row has **4 frames**, which play **left to right**, then loop back to the first one.
- The game shows one frame at a time, so the character looks like it's moving.
- Plan on about **5 frames a second** (each frame shows for about 0.2 seconds), so one
  row is a bit under a second long.

### Layers (heroes, troops and bandits)

Garrison troops and bandits are **three sheets stacked on top of each other**, like paper cut-outs:

| Bottom to top | Sheet | What's on it |
| --- | --- | --- |
| 1 (bottom) | `body.png` | A plain person: skin, hair, plain clothes. Every troop and bandit uses it. |
| 2 (middle) | `armor/<id>.png` | Just the armor (and its helmet or hood), nothing else. |
| 3 (top) | `weapons/<id>.png` | Just the weapon, held in the hand. |

So a guard in plate armor with a short sword is `body.png`, then `armor/plate-armor.png` on top,
then `weapons/short-sword.png` on top of that. Because they're stacked, **every layer must be
drawn in exactly the same pose, frame by frame**, or the armor slides off the body and the
sword floats away from the hand. The templates show you the pose for every frame.

**Heroes** (the adventurers from the inn) have their own look (n: "I wanna see their face + hair
at all times"), so they're stacked from their own sheets:

| Bottom to top | Sheet | What's on it |
| --- | --- | --- |
| 1 (bottom) | `body/<gender>-<skin>.png` | A **bald** person with a man's or a woman's face, in one skin tone: `male-pale`, `male-tan`, `male-brown`, `female-pale`, `female-tan`, `female-brown`. |
| 2 | `hero-armor/<id>.png` | The armor with **no helmet, hood or face cover**, so the face and hair always show (plate keeps its neck guard, robes and the padded vest a collar, the combat suit its neck wrap). Same stats as the normal armor. |
| 3 | `hair/<style>-<color>.png` | Just the hair, following the head in every frame. It goes over the armor, so long hair and braids hang down over the back. |
| 4 (top) | `weapons/<id>.png` | The same weapon sheets everyone uses. |

Hair styles: `short`, `spiky`, `flattop` (men) and `ponytail`, `braid`, `bob`, `middle-part`, `long`
(women). Colors: `pink`, `teal`, `blue`, `red`, `brown`, `black`, `white`, `blonde`. So a woman with
a teal bob is `hair/bob-teal.png`. The looks themselves (and their colors) are in
[`src/config/heroLooks.ts`](../../../src/config/heroLooks.ts); the inn picks one for each new hero.
Troops and bandits keep `body.png` and `armor/<id>.png`, helmets and hoods included.

Gear tiers (Copper up to Red diamond, see `src/gear/gearTiers.ts`): every weapon (but the
Copper-only wooden club) and every hero armor has **a sheet per tier**. Nothing is tinted: only the
metal parts change. On Copper, Bronze, Silver and Gold the tips and edges (blade edges, arrow, bolt
and spear tips, the hammer's striking faces, the shield's rim, plate rims, buckles and studs) take
that metal's color; on the gem tiers (Onyx and up) they take the gem's color and small gems are set
into the metal. Robes, the padded vest and the combat suit are cloth, so only their trim, buckles
and clasps change (Copper keeps its own trim). The tier sheets' names and folders are in
[`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md#tier-names).

A hero is drawn from these sheets **everywhere they appear**: on the battle board and fight cards,
standing in their gear on the inn and barracks cards, and in every round **portrait** (the inn,
recruits waiting to be hired included, the barracks, the quest screens and the battle popup). A
portrait is the hero's first `idle` frame (body, hero armor and hair, no weapon) cut to a 30 x 30
square around the head, using the head's spot from `layout.json` (`heads`). So a hand-drawn body,
hair or hero armor sheet shows up in the portraits too. A hero from a battle saved before looks
existed is drawn in the default look (a man, tan skin, short brown hair). The Info tab's
**Animations** page shows every hero body, every hair style and every hero armor.

Leave a layer see-through anywhere it shouldn't cover the one below. For example, a hero armor
sheet leaves the head empty so the body's face shows through, and a hair sheet leaves the face empty.

### Enemies

An enemy is **one whole picture per frame**: one sheet per enemy, nothing stacked on top.
Draw the enemy, its clothes and its weapon all together.

### Unique heroes (Noelani, Vairess, Penelope)

A unique hero (`src/config/uniqueHeroes.ts`) has her own look and gear that never change, so she is
**one whole picture per frame too**: `unique/<id>.png`, nothing stacked on top. Draw her body, face,
hair, outfit and weapons all together. Her sheet is a **hero** sheet in every other way: **192 x 288,
the same 6 rows, facing right**, head and feet in the hero spots (section 4), because her round
portrait is cut from her first idle frame like every hero's.

The first one is **Noelani** (`unique/noelani.png`): long blue hair (her own: spiky on top, falling in gentle waves down her
back), a sleeveless red crop top, baggy
white pants and a pistol in each hand. She attacks with her `shoot-gun` row, **both arms out**:
frame 1 brings both pistols up, frame 2 aims, frame 3 fires the front pistol, frame 4 the back one.
Her `shoot-bow` row is the same (she has no bow). Those two rows don't follow the template's hand
dots (they're for one long gun): follow her faint drawing in `templates/unique/noelani.png`.

**In battle she rides a brown horse** (n: "use her like regular standing portrait thing for most
things EXCEPT in battle she should be riding a brown horse"): the battle board and fight cards draw
her from a second, bigger sheet, `unique/noelani-mounted.png`, **256 x 192**: 4 frames of **64 x 64**
across, 3 rows (`idle`, `walk`, `shoot`), facing right, hooves on y = 61 (the ground line 2 pixels
above the bottom, like a hero's feet). `shoot` is her attack: the horse rears up and turns a little
to its left (frames 1 and 2), she fires her pistol (frame 3, the muzzle flash) and the horse comes
down (frame 4). The game draws a 64-pixel frame a third bigger than a hero's and stands it on the
same spot, so her pixels match everyone's. `src/config/uniqueHeroes.ts` names it (`battleSheet`);
everything else (cards, portraits, Info previews) keeps her standing sheet. Its template is
`templates/unique/noelani-mounted.png`; a hand-drawn one goes at `custom/unique/noelani-mounted.png`.

She also has a big **dialogue portrait** for the story scenes, `public/art/portraits/noelani.png`:
**96 x 144**, one picture, facing right (the game flips it when she talks from the right side). For
now it's just her sprite made bigger: the middle 32 x 48 of her first `idle` frame, 3 times bigger,
made from her sheet each time the sheets are drawn. It's its own file so a real portrait can replace
it later. Its templates are in `public/art/portraits/templates/`. Every size, path and step is in
[`../REPLACE-THE-ART.md`, section 2.6](../REPLACE-THE-ART.md#26-unique-heroes-noelani-vairess-penelope-and-the-dialogue-portraits).

The second is **Vairess** (`unique/vairess.png`), a small fairy: long pink hair, **half see-through**
teal butterfly wings (alpha about 55%, with a solid rim and veins), a green leaf tunic and shorts,
and glowing gauntlets. She's about **70% of a hero's height** and **hovers** (toes near y 40, never
on the ground line), so her poses are her own (`scripts/sprites/unique/parts/vairessPoses.mjs`) and
don't follow the template's hand and feet dots: follow her faint drawing. `idle` bobs while her
wings flutter, `walk` is her flying along, `swing` is **her punch** (draw back, streak forward with
a pink sparkle trail, the jab with a burst of light, drift back) and both shooting rows are copies
of it (she has no bow or gun), and `cast` is her Fae talents (hands raised and shining). She has
**no battle sheet**: this one sheet is used in battle too. Her portrait, `portraits/vairess.png`,
is made from it the same way as Noelani's. Her four Fae talents each have an effect sheet:
`effects/fairydust.png`, `sparkleshield.png`, `blink.png` (6 frames: pop out, then pop in) and `faeTrick.png`.

The third is **Penelope** (`unique/penelope.png`): spiky red hair, a black and white maid dress
with a white apron and a frilly white headband, white stockings, black shoes and a **HUGE spiked
club** (n: about twice her height). She stands in the hero spots. A hero frame can't hold that club,
so here it's as big as fits on her shoulder (about her height), and her attack rows just heft it.
**In battle she has a battle sheet** like Noelani's horse, `unique/penelope-battle.png`, **704 x 880**:
4 frames of **176 x 176** across, 5 rows (`idle`, `walk`, `smash`, `bodyguard`, `cast`), facing
right. She's drawn exactly as in a hero frame, moved to the bottom middle (feet on y = 173), and the
rest is room for the 80-pixel club. `smash` is her attack (haul the club up, hold it cocked over
her head, whip it over, slam it down), played over the Great Hammer's beats; `bodyguard` is the club
planted behind her and her front arm thrown out, palm open (she stands in it on the board while she
guards an ally, and plays it on the fight card when she leaps in front of them to take a hit). The game draws a 176-pixel frame 176 / 48
times bigger than a hero's and stands it on the same spot, so her pixels match everyone's. Her
portrait, `portraits/penelope.png`, is made from her standing sheet like Noelani's.

---

## 2. Rows and frames

Every frame is **48 x 48 pixels**. There are always **4 frames across**, so every sheet is
**192 pixels wide** (4 x 48). How tall it is depends on how many rows it has. (Effects are
different: one row of their own size, see section 6.) The exact size of every sheet is in
[`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md#21-every-kind-of-sheet).

### Hero sheets (bodies, armor, hair, weapons, unique heroes): 192 x 288 pixels, 6 rows

| Row | Pixels from the top | Name | What it shows |
| --- | --- | --- | --- |
| 1 | 0 to 47 | `idle` | Standing still, breathing (the body sinks 1 pixel in frames 3 and 4). |
| 2 | 48 to 95 | `walk` | Walking: legs step forward and back, arms swing. |
| 3 | 96 to 143 | `swing` | A melee attack: arm up behind the head (frames 1-2), then chop forward and down (frames 3-4). |
| 4 | 144 to 191 | `shoot-bow` | Shooting a bow: nock an arrow, draw the string back, let go (frame 4). |
| 5 | 192 to 239 | `shoot-gun` | Firing a gun (musket, hand crossbow, mortar): raise it, aim at the shoulder, fire and kick back (frame 4). |
| 6 | 240 to 287 | `cast` | Raising the hands forward to cast a spell. |

Frame columns are the same on every sheet:

| Frame | Pixels from the left |
| --- | --- |
| 1 | 0 to 47 |
| 2 | 48 to 95 |
| 3 | 96 to 143 |
| 4 | 144 to 191 |

### Enemy sheets: 192 x 96 pixels, 2 rows

| Row | Pixels from the top | Name | What it shows |
| --- | --- | --- | --- |
| 1 | 0 to 47 | `idle` | Standing still. |
| 2 | 48 to 95 | `attack` | Its attack (a swing, a bite, a shot, a spell, whatever suits it). |

Six sheets have a 3rd row under those two (96 to 143), so they're **192 x 144**: the dragon's
`breathe` (rearing back, then fire pouring from its jaws; its `attack` row is its claws), and a
`walk` row for the default captain (`navy_captain`), your riflemen and sailors (`navy_rifleman`,
`navy_sailor`) and the pirates on deck (`pirate_rifleman`, `pirate_deckhand`). `layout.json` lists
them under `enemyExtraRows`.

### Which way they face

- **Heroes face right.**
- **Enemies face left** (toward the heroes). Draw them facing left in your sheet.

Draw each sheet facing that one way only. On the battle board the game mirrors a sprite when the unit looks the other way: a hero who walked left, a monster that walked right, or a bandit (drawn with the hero layers, so facing right) on the enemy side. Units turn the way they last walked left or right and toward whoever they attack (see `src/battle/board/facing.ts`). Carts and gate doors never flip. The fight card mirrors sprites the same way, so the attacker always looks right and the defender left.

---

## 3. The templates and their marks

Use these. They're made to be painted over. Every sheet has its own template at the same path
under [`templates/`](templates/) (hair has one per style), the exact size of the sheet, with the
placeholder drawn faintly underneath to trace over, plus blank ones (`hero-template.png`,
`enemy-template.png`, `hair-template.png`, `effect-16.png` to `effect-48.png`, `effect-32-6-frames.png`) and big labelled
guides. The full list, with sizes, is in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md#25-the-templates).

### Hero guide

![Hero sheet guide: 4 frames across, rows idle, walk, swing, shoot-bow, shoot-gun, cast, with the hands and feet marked](templates/hero-template-guide.png)

### Enemy guide

![Enemy sheet guide: 4 frames across, rows idle and attack](templates/enemy-template-guide.png)

### What the marks mean

| Mark | Colour | Meaning |
| --- | --- | --- |
| Front hand | **red** dot | The hand nearer to you. **Weapon grips go here.** |
| Back hand | **blue** dot | The hand further away. Two-handed weapons (bows, muskets, staffs) touch this one too. |
| Feet | **green** dots | Where each foot touches the ground. |
| Body guide | grey outline | The head circle, the chest box, and the arms and legs as lines. Draw the body (and armor) over this. |
| Ground line | grey line | y = 46. Feet stand on the row just above it (y = 45). |
| Middle line | dotted grey (enemies only) | The middle of the frame. Keep enemies roughly centred on it. |
| Frame edge | teal box | The edge of each 48 x 48 frame. Nothing may cross it. |

The enemy template's grey figure is just a size guide: a person-sized enemy (like the
skeleton) fills about that much. Big enemies (trolls, the boss) can fill more of the frame,
small ones (slimes, worms) less. All of them stand on the ground line.

---

## 4. Where things sit in a hero frame

Every number here is a pixel **inside one 48 x 48 frame**, counted from its top-left corner,
which is (0, 0). `x` goes right, `y` goes down. So (29, 32) means 29 pixels from the left edge
of the frame and 32 pixels down from its top edge.

These are always the same:

- **Ground:** the feet stand on **y = 45**. Leave y = 46 and 47 empty (that's just floor).
- **Head:** a circle about **18 pixels wide and 17 tall**, centred at **(24, 13)**.
  So it spans roughly x 15 to 33 and y 5 to 21.
- **Chest:** a box from **x 19 to 28**, **y 23 to 34**.
- **Shoulders:** front (27, 24), back (21, 24).
- **Hips:** front (26, 34), back (22, 34).
- **Bob:** in some frames the whole upper body sinks **1 pixel** (head centre at (24, 14)).
  When it does, the head, chest, shoulders and hips all move down 1. The tables below show
  which frames bob (look at the head centre).

Draw armor **in the same pose as the body** in every frame: same head position, same arms, same
legs. Draw a weapon **with its grip on the red front hand** (and touching the blue back hand
for two-handed weapons), in every frame of the rows it draws (idle, walk, cast and its attack; see the weapon list below).

### Row 1: idle

| Frame | Front hand (red) | Back hand (blue) | Front foot | Back foot | Head centre |
| --- | --- | --- | --- | --- | --- |
| 1 | 29, 32 | 19, 32 | 26, 45 | 22, 45 | 24, 13 |
| 2 | 29, 32 | 19, 32 | 26, 45 | 22, 45 | 24, 13 |
| 3 | 29, 33 | 19, 33 | 26, 45 | 22, 45 | 24, 14 |
| 4 | 29, 33 | 19, 33 | 26, 45 | 22, 45 | 24, 14 |

### Row 2: walk

| Frame | Front hand (red) | Back hand (blue) | Front foot | Back foot | Head centre |
| --- | --- | --- | --- | --- | --- |
| 1 | 27, 32 | 22, 31 | 30, 45 | 18, 45 | 24, 13 |
| 2 | 29, 33 | 20, 33 | 25, 44 | 23, 45 | 24, 14 |
| 3 | 31, 31 | 18, 32 | 18, 45 | 30, 45 | 24, 13 |
| 4 | 29, 33 | 20, 33 | 23, 45 | 25, 44 | 24, 14 |

A foot at y = 44 is lifted 1 pixel off the ground (mid-step).

### Row 3: swing

| Frame | Front hand (red) | Back hand (blue) | Front foot | Back foot | Head centre |
| --- | --- | --- | --- | --- | --- |
| 1 | 21, 14 | 19, 30 | 28, 45 | 19, 45 | 24, 13 |
| 2 | 27, 11 | 20, 29 | 28, 45 | 19, 45 | 24, 13 |
| 3 | 35, 24 | 21, 30 | 30, 45 | 19, 45 | 24, 14 |
| 4 | 33, 32 | 21, 31 | 30, 45 | 19, 45 | 24, 14 |

In frames 1 and 2 the front arm is raised **behind the head** (the hand is at head height),
so in those two frames the head covers the arm. Weapons point: back over the shoulder (frame 1),
straight up (frame 2), forward (frame 3), forward and down (frame 4).

### Row 4: shoot-bow

| Frame | Front hand (red) | Back hand (blue) | Front foot | Back foot | Head centre |
| --- | --- | --- | --- | --- | --- |
| 1 | 33, 24 | 29, 25 | 28, 45 | 19, 45 | 24, 13 |
| 2 | 35, 23 | 25, 23 | 28, 45 | 19, 45 | 24, 13 |
| 3 | 35, 23 | 23, 23 | 28, 45 | 19, 45 | 24, 13 |
| 4 | 35, 23 | 21, 21 | 28, 45 | 19, 45 | 24, 13 |

The front hand holds the bow out in front; the back hand nocks the arrow (frame 1), draws
the string back (frames 2-3), and flicks back and up as it lets go (frame 4).

### Row 5: shoot-gun

| Frame | Front hand (red) | Back hand (blue) | Front foot | Back foot | Head centre |
| --- | --- | --- | --- | --- | --- |
| 1 | 31, 28 | 25, 28 | 28, 45 | 19, 45 | 24, 13 |
| 2 | 34, 23 | 27, 23 | 28, 45 | 19, 45 | 24, 13 |
| 3 | 34, 23 | 27, 23 | 28, 45 | 19, 45 | 24, 13 |
| 4 | 33, 23 | 26, 23 | 28, 45 | 19, 45 | 24, 13 |

Frame 1 brings the gun up from the hip, tilted up. Frames 2-3 hold it level at the shoulder:
the front hand under the barrel, the back hand on the trigger. Frame 4 is the shot: both hands
kick back 1 pixel, and the gun's sheet draws the flash and smoke.

### Row 6: cast

| Frame | Front hand (red) | Back hand (blue) | Front foot | Back foot | Head centre |
| --- | --- | --- | --- | --- | --- |
| 1 | 29, 27 | 27, 28 | 26, 45 | 22, 45 | 24, 13 |
| 2 | 33, 21 | 31, 22 | 26, 45 | 22, 45 | 24, 13 |
| 3 | 36, 19 | 34, 20 | 26, 45 | 22, 45 | 24, 14 |
| 4 | 34, 22 | 32, 23 | 26, 45 | 22, 45 | 24, 14 |

Both hands come up together and reach forward and up.

The same hand positions are in [`layout.json`](layout.json) under `"hands"`, if you'd rather read them there.

---

## 5. Draw it in your app

### Pick an app

Any pixel art app works. Some good ones:

- **Piskel** - free, runs in your web browser at piskelapp.com, nothing to install. Good for a first try.
- **LibreSprite** - free, download and install. Works like Aseprite.
- **Pixelorama** - free, download and install.
- **Aseprite** - paid (about $20), the most popular one.

### Open the template

The easiest way: **open the template PNG itself** in your app (File > Open, or Import in Piskel).
The canvas is then already the right size.

- Body, armor, hair or weapon sheet: open its own template, like `templates/armor/plate-armor.png`,
  `templates/hair/ponytail.png` or `templates/weapons/short-sword.png` (192 x 288), or the blank
  `templates/hero-template.png`.
- Enemy sheet: open that enemy's own template, `templates/enemies/<id>.png` (for example
  `templates/enemies/lich.png`), or the plain `templates/enemy-template.png` (192 x 96).
- Effect sheet: open `templates/effects/<id>.png`, or `templates/effect-<size>.png` for a new one.

If you'd rather start from a blank canvas, make a new picture that is **192 wide and 288 tall**
(or 192 x 96 for an enemy), with a **transparent** background, then import the template into it.

Turn on a **48 x 48 grid** so you can see where each frame ends:

- **Aseprite / LibreSprite:** View > Grid Settings, set width 48 and height 48, then View > Show > Grid.
- **Pixelorama:** set the grid to 48 x 48 in its Preferences, then turn the grid on in the View menu.
- **Piskel:** the template's teal frame edges already show where each frame ends.

You'll want to zoom in a lot (800% or more). A 48 x 48 frame is tiny.

### Draw

1. **Add a new layer above the template** and draw only on that new layer. The template stays
   underneath as tracing paper.
2. Use the **pencil** tool (1 pixel, hard edge). No soft brushes, no blur.
3. Draw frame by frame, matching the guide marks in each frame:
   - **Body:** a person over the grey outline, standing on the ground line, hands on the dots.
   - **Armor:** only the armor, shaped around the grey outline as if the body were there.
   - **Hair:** only the hair, around the head mark (use the hair template); leave the face see-through.
   - **Weapon:** only the weapon, with its grip on the red dot.
   - **Enemy:** the whole enemy, facing **left**, standing on the ground line.
4. Fill every frame of every row. An empty frame shows as nothing in the game.

### Export

1. **Delete the template layer.** If you don't, the grey lines and coloured dots end up in the game.
2. Export / Save As **PNG**, at **100% (1x) scale**:
   - **Aseprite / LibreSprite:** File > Export (or Save As) and pick `.png`. Keep the scale at 100%.
   - **Pixelorama:** File > Export, PNG, scale 100%.
   - **Piskel:** Export (right-hand side) > PNG > Download.
3. Name it exactly as in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md), for example `plate-armor.png`.

Keep your app's own file (like `plate-armor.aseprite`) somewhere else so you can edit it later.
Only the PNG goes into the game.

### Then

Put the PNG in its `custom/` folder, check it with `npm run check-sprites`, look at it with
`npm run dev`, and push: [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md) has the exact path for
every sheet, what the checker says, where to look in the game, the common mistakes, and how to go
back to the placeholder.

---

## 6. Drawing effects

When someone attacks or casts in battle, a fight card pops up, and a little **effect** plays
across it: an arrow flies from the archer to the target, a Fireball flies and bursts, a Heal
glows on the one healed, a sword hit flashes a slash. Each effect is its own small sprite sheet,
and you can replace any of them the same way as the others.

### How an effect sheet is laid out

An effect sheet is **one single row** of frames (no rows for different animations).

- Each frame is a **square**. Different effects use different square sizes (16, 24, 32 or 48
  pixels), listed in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md#24-effects-arrows-spells-and-slashes).
- Most effects have **4 frames**; `blink` has 6. Frames play **left to right**.
- So a sheet is **frames x size wide** and **size tall**. For example `arrow.png` has 4 frames of
  24 x 24, so it's **96 x 24** pixels.

How it plays depends on the effect (the "How it plays" column of that table):

- **flies:** the frames loop over and over while it flies from the one acting (on the left of the
  card) to each target (on the right). **Draw it pointing right**, the way it flies. The game
  turns it to aim at the target and, for a miss, lets it fly on past.
- **lobbed high:** like flies, but it goes up in an arc. Draw it pointing right too; the game tilts it.
- **once, on each target / on the shooter / on the one acting:** the frames play **once**, start
  to end, centred on that fighter, then it's gone. Make frame 1 the start (a spark) and the last
  frame the end (fading smoke, a last twinkle).
- **stretched across:** Lightning, Dr Warmachine's flamethrower and the dragon's breath. Draw it **from the left edge to the right edge** of
  the frame, through the middle. The game stretches the frame across the whole gap from the
  caster to the target (wider only, not taller), and loops the frames so it crackles.

Effects are drawn at the **same pixel size as the fighters**: one pixel of a 48 x 48 effect is
as big as one pixel of a hero. So a 48 x 48 explosion is about as big as a whole hero, and a
16 x 16 bullet is a third of one. Keep the middle of the effect in the middle of the frame
(for "flies" effects, the tip can point at the right edge).

Every effect's file name, frame size, frame count, sheet size and what it's for is in
[`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md#24-effects-arrows-spells-and-slashes). The drawn
placeholders are in [`effects/`](effects/), and each has a template in `templates/effects/` that's
already the right size.

### Effect rules

Every rule for the other sheets still holds (PNG, see-through background, hard pixels, exact name,
export at 100%), with two differences:

- **The size is the effect's own:** frames x size wide, size tall. Not 192 wide.
- **No outline needed.** Glows, fire and sparks usually look better without the dark outline the
  characters have. Solid things (an arrow, a knife, a rock) look better with one.

`npm run check-sprites` checks effect sheets too. If the size is wrong it says what it should be,
for example `WRONG  art/sprites/custom/effects/arrow.png is 192 x 48 pixels, but should be 96 x 24 (4 frames of 24 across, 1 row)`.

You can change how long an effect takes, or which effect a weapon or spell uses, in
`src/config/effects.ts`. If you change the number of frames in a sheet, change it in its
drawing script too (`scripts/sprites/effects/<name>.mjs`, `frames`), run
`node scripts/draw-sprite-sheets.mjs`, and your custom sheet must then have that many frames.

---

## For whoever changes the code

- **[ANIMATION.md](ANIMATION.md) explains the whole animation system in depth**: the pose skeleton and joints, how
  a pose becomes pixels and a sheet, `layout.json`, how layers stack, how rows are played (the clock, steps, facing
  and flipping), which row each battle action plays, the fight card's jump, smash and effects, and step-by-step
  walkthroughs for adding an animation row or a new enemy sheet.
- The placeholders are drawn by `scripts/draw-sprite-sheets.mjs` (run `node scripts/draw-sprite-sheets.mjs`),
  which also writes `layout.json` and then redraws the templates. The poses are in `scripts/sprites/frame.mjs`
  and the body in `scripts/sprites/body.mjs`. Each armor, weapon, enemy and effect is one file in
  `scripts/sprites/armor/`, `weapons/`, `enemies/` or `effects/` (shared bits in the armor, enemy and effect folders' `parts/`),
  found by the script by itself: to add one, copy a file there and run the script again. An enemy file
  whose `rows` has more than idle and attack gets extra rows (the dragon's `breathe`).
- The heroes' looks: `scripts/sprites/body.mjs` also draws the bald hero bodies (`heroBodyDrawer(gender, skin)`,
  a man's and a woman's face), `scripts/sprites/hair.mjs` draws every hair style (one function each, around
  the head joint), and every armor file that exports `forHeroes` is drawn a second time with
  `{ headCover: false }` into `hero-armor/`. The skin and hair colors are copied from `src/config/heroLooks.ts`
  into `scripts/sprites/heroLooks.mjs` (a test checks they match). The sheet ids are made by
  `src/sprites/heroLookSheets.ts` (`heroBodySheetId`, `hairSheetId`); the sheet kinds are `body` (with an id),
  `hair` and `heroArmor` in `src/sprites/spriteSheets.ts`.
- Unique heroes: each is one file in `scripts/sprites/unique/` (like `noelani.mjs`, its colours in
  `unique/parts/noelaniLook.mjs`), drawn whole into `unique/<id>.png` on the hero rows. A file may export
  `poses` for rows whose poses aren't the heroes' own (Noelani's two-pistol shot). `layout.json` lists them
  under `unique`; the sheet kind is `unique`, and `src/sprites/unitSprites.ts` draws any unit or adventurer
  with `uniqueHeroId` from it (and her attack plays `shoot-gun`, `src/sprites/attackRows.ts`). A file that
  exports its own `frame` (size) and `rows` (each row's poses) is a **battle sheet** instead, drawn at that
  size with only those rows and listed under `battleSheets` in `layout.json`: Noelani on her brown horse,
  `noelani-mounted.mjs` (the horse is `unique/parts/brownHorse.mjs`; her parts shared with her standing
  sheet are `unique/parts/noelaniParts.mjs`). Her config's `battleSheet` makes the battle board and fight
  cards draw her from it (`battleLayersOf` in `unitSprites.ts`) and play its `attackRow` (`shoot`). Her dialogue
  portrait is made by `scripts/draw-portrait-art.mjs` from the sheet that `scripts/portraits/<id>.mjs` names
  (its first idle frame scaled up; the crop, scale, custom check and templates are in
  `scripts/portraits/portraitRules.mjs`); `draw-sprite-sheets.mjs` runs it last, after the sheets. In the game, `src/sprites/dialoguePortraits.ts` picks the file and whether to mirror it, and
  `src/ui/uniqueHeroes/DialoguePortrait.tsx` shows it.
- Gear tiers: each weapon and armor file's `draw(canvas, pose, row, options)` takes `options.tier`
  (Copper when left out) and colors only its own metal tips, edges, trim and gems for that tier, with the
  helpers in `scripts/sprites/tierParts.mjs` (cloth armor uses `scripts/sprites/armor/parts/tierLook.mjs`;
  the colors come from `scripts/tier-art/tierPalette.mjs`). The sheet script draws every weapon (but one
  with `tiered = false`, the club) and every hero armor once per tier above Copper into `tiers/`, and lists
  them in `layout.json`; `scripts/sprites/tierSheets.mjs` turns that list into paths for the templates and
  the custom sheet check. In the game, `src/sprites/unitSprites.ts` keeps the tier in a weapon or hero
  armor layer's id (`dagger@sapphire`) and `src/sprites/sheetUrls.ts` finds its sheet in `tiers/`.
- Add `--preview` (`node scripts/draw-sprite-sheets.mjs --preview`) to also write an animated GIF of every
  sheet to `/tmp/sprite-preview/` (or `SPRITE_PREVIEW_DIR`). It needs ImageMagick's `convert`; the code is in
  `scripts/sprites/preview-gif.mjs`. The Info tab's Animations page plays every sheet in the game too.
- The small still pictures (`public/art/enemies/`, `public/art/gear/` and so on) are not sprite sheets. They're
  drawn by `scripts/draw-enemy-art.mjs`, `draw-weapon-art.mjs`, `draw-armor-art.mjs` and `draw-gear-art.mjs`,
  with their parts in `scripts/enemy-art/`, `weapon-art/`, `armor-art/` and `gear-art/`.
- Which sheet to show (custom or placeholder) is in `src/sprites/sheetUrls.ts`, and how to cut a frame out of it in `src/sprites/spriteSheets.ts`;
  `src/ui/art/sprites.ts` finds the custom files; `src/sprites/unitSprites.ts` picks a unit's layers and `src/sprites/attackRows.ts` the row it plays when it acts;
  `src/ui/battle/units/SpriteFigure.tsx` draws them. `npm run check-sprites` is `scripts/check-custom-sprites.mjs`
  (its rules in `scripts/custom-sprites/checkSheet.mjs` for sheets, `checkBackground.mjs` for the screen backgrounds in
  `public/art/backgrounds/custom/`, `scripts/portraits/portraitRules.mjs` for the dialogue portraits in `public/art/portraits/custom/`). `npm run png-to-svg` (`scripts/png-to-svg.mjs`, rules in `scripts/custom-sprites/pngToSvg.mjs`)
  swaps one of the still SVG pictures for a PNG of the same size by writing the PNG into that SVG file.
- [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md) lists every picture's file, size, rows and place for artists. When a sheet,
  a picture, a size or a template changes, update it there (this page only explains how to draw).
- The effect sheets are drawn by the same script from `scripts/sprites/effects/` (one file each:
  `id`, `frames`, `size` and `draw(canvas, frame)`). Which effect a weapon, enemy or spell uses, and
  every effect's timing, is in `src/config/effects.ts`; `src/battle/scenes/sceneEffects.ts` picks it and
  `src/ui/battle/effects/SceneEffect.tsx` plays it over the fight card.
- The templates are drawn by `scripts/draw-sprite-templates.mjs` from the same poses and from
  `layout.json` (run `node scripts/draw-sprite-templates.mjs`; `draw-sprite-sheets.mjs` runs it at the end).
  The marks (`templates.mjs`), the big labelled guides (`guides.mjs`) and the per-enemy and per-effect
  templates are in `scripts/sprite-templates/`; the PNG writer every script shares is `scripts/png.mjs`.
  A test fails if any enemy, effect, weapon, hero look, troop body, troop armor, tier, unique hero or battle sheet has no template of the right size
  (and `scripts/portraits/tests/` if a dialogue portrait or its template is missing or the wrong size).
- If the frame size, the rows or the poses ever change, redraw every sheet and the templates,
  and update this page.
