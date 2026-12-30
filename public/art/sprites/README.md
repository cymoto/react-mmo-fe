# Sprite sheets: how to make your own and drop it in

Every picture of a hero or enemy in battle comes from a **sprite sheet** in this folder.
The ones here now are placeholders drawn by code. You can replace any of them with your own
drawing, and you never have to touch the code to do it.

**The short version:**

1. Open a template from [`templates/`](templates/) in a pixel art app.
2. Draw on a new layer on top of it, in the same poses.
3. Delete the template layer and export a PNG at the exact size.
4. Save it as `public/art/sprites/custom/<kind>/<id>.png` (names below; effects like arrows and
   spells are in section 8).
5. Run `npm run check-sprites`. Fix anything it says is WRONG.
6. Commit and push. The live site rebuilds and uses your sheet.

The rest of this page explains every step.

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
and clasps change (Copper keeps its own trim). The Copper sheet keeps the plain name
(`weapons/dagger.png`, `hero-armor/plate-armor.png`); every other tier sits in a `tiers/` folder beside
it, named `<id>@<tier>.png` (`weapons/tiers/dagger@sapphire.png`, `hero-armor/tiers/plate-armor@redDiamond.png`).
The tier names are the money tiers: `bronze`, `silver`, `gold`, `onyx`, `amethyst`, `citrine`, `garnet`,
`peridot`, `topaz`, `aquamarine`, `opal`, `tanzanite`, `sapphire`, `emerald`, `ruby`, `diamond`,
`alexandrite`, `redDiamond`. Troops' and bandits' helmeted armor (`armor/<id>.png`) has only its
Copper sheet.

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

---

## 2. Exact sizes

Every frame is **48 x 48 pixels**. There are always **4 frames across**, so every sheet is
**192 pixels wide** (4 x 48). How tall it is depends on how many rows it has.

### Hero sheets (bodies, armor, hair, weapons): 192 x 288 pixels, 6 rows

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

A few enemies have a special move with a row of its own, under those two. Their sheet is one
row (48 pixels) taller for each, and `layout.json` lists them under `enemyExtraRows`:

| Enemy | Sheet size | Extra row | What it shows |
| --- | --- | --- | --- |
| `dragon` (Naeruhn, the dragon boss) | 192 x 144 | 3: `breathe` (96 to 143) | Rearing back, then fire pouring from its jaws. Its `attack` row is its claws. |
| `navy_captain` (your default captain, not an enemy) | 192 x 144 | 3: `walk` (96 to 143) | Walking with the pistol at the hip. He's on your side, so the board plays a walk row while you move him. |
| `navy_rifleman`, `navy_sailor` (your riflemen and sailors on deck, not enemies) | 192 x 144 | 3: `walk` (96 to 143) | Walking with the musket on the shoulder, or the club held low. They're on your side, so the board plays it while you move them. |
| `pirate_rifleman`, `pirate_deckhand` (the pirates on deck) | 192 x 144 | 3: `walk` (96 to 143) | Walking with the musket on the shoulder, or the club held low, while they move on the pirates' turn. |

### Which way they face

- **Heroes face right.**
- **Enemies face left** (toward the heroes). Draw them facing left in your sheet.

Draw each sheet facing that one way only. On the battle board the game mirrors a sprite when the unit looks the other way: a hero who walked left, a monster that walked right, or a bandit (drawn with the hero layers, so facing right) on the enemy side. Units turn the way they last walked left or right and toward whoever they attack (see `src/battle/board/facing.ts`). Carts and gate doors never flip. The fight card mirrors sprites the same way, so the attacker always looks right and the defender left.

---

## 3. The templates

Use these. They're made to be painted over.

| File | Size | What it's for |
| --- | --- | --- |
| [`templates/hero-template.png`](templates/hero-template.png) | 192 x 288 | Open this to draw a body, armor or weapon sheet. See-through, faint guide marks. |
| [`templates/enemy-template.png`](templates/enemy-template.png) | 192 x 96 | A plain 2-row enemy sheet with a person-sized figure. See-through, faint guide marks. |
| [`templates/hero-template-guide.png`](templates/hero-template-guide.png) | big | The hero marks 4 times bigger, with labels. Keep it open next to your drawing. |
| [`templates/enemy-template-guide.png`](templates/enemy-template-guide.png) | big | The enemy marks 4 times bigger, with labels. |
| [`templates/enemies/<id>.png`](templates/enemies/) | that enemy's sheet size | **One per enemy** (`lich.png`, `dragon.png`, ...). The exact size and rows of that enemy's sheet (the dragon's has its 3rd `breathe` row), the guide lines, and the current placeholder drawn faintly underneath to trace over. The row names and the enemy's name are written in the first frame. |
| [`templates/effects/<id>.png`](templates/effects/) | that effect's sheet size | **One per effect** (`arrow.png`, `fireball.png`, ...), the same way: exact size, frame edges, a dotted cross through the middle of each frame, and the placeholder faint underneath. |
| [`templates/hair-template.png`](templates/hair-template.png) | 192 x 288 | The hero marks plus the **head**: its outline (the bodies are bald), a dot in its middle that sinks a pixel when the hero bobs, and the eye spot (heroes are drawn with no eyes now, but hair must still never cover that part of the face). Use it for a new hair sheet. |
| [`templates/hair-template-guide.png`](templates/hair-template-guide.png) | big | The hair marks 4 times bigger, with labels. |
| [`templates/body/<gender>-<skin>.png`](templates/body/) | 192 x 288 | **One per hero body**, with that body faint underneath. |
| [`templates/hair/<style>.png`](templates/hair/) | 192 x 288 | **One per hair style** (the head marks, with that style faint underneath). Draw each color as its own sheet. |
| [`templates/hero-armor/<id>.png`](templates/hero-armor/) | 192 x 288 | **One per hero armor**, with the open-faced armor faint underneath. |
| [`templates/weapons/<id>.png`](templates/weapons/) | 192 x 288 | **One per weapon**, with the weapon faint underneath (in the hand, on the hero marks). |
| [`templates/weapons/tiers/<id>@<tier>.png`](templates/weapons/tiers/), [`templates/hero-armor/tiers/<id>@<tier>.png`](templates/hero-armor/tiers/) | 192 x 288 | **One per tier sheet** (each weapon and hero armor in every tier above Copper), with that tier's sheet faint underneath and the item and tier written in the first frame. |
| [`templates/effect-16.png`](templates/effect-16.png), [`-24`](templates/effect-24.png), [`-32`](templates/effect-32.png), [`-48`](templates/effect-48.png) | 64 x 16, 96 x 24, 128 x 32, 192 x 48 | A blank effect sheet of each frame size, for a brand new effect. |

For an enemy or an effect, use its own template from `templates/enemies/` or `templates/effects/`:
it's already the right size and shows what's there now. There's one for every sheet in
[`layout.json`](layout.json), and they're redrawn whenever the placeholders are.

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

## 5. File rules

Your PNG must follow every one of these, or it'll look wrong in the game:

- **PNG file.** Not JPG, not GIF, not the app's own file type (`.aseprite`, `.piskel`). Export as PNG.
- **Transparent background.** Everything that isn't the character must be see-through,
  not white, not black. (In most apps the checkerboard pattern means see-through.)
- **RGBA** (colour with transparency). Most apps do this by default when the background is transparent.
- **Hard pixels, no smoothing.** Use the pencil tool, not a soft brush, and turn off
  anti-aliasing. Every pixel should be fully one colour. If you scale anything, use
  "nearest neighbour".
- **Exact size:** hero sheets **192 x 288**, enemy sheets **192 x 96** (the dragon's **192 x 144**),
  effect sheets their own size (section 8). Not 193, not 384, not 768.
  Export at **100% / 1x**.
- **Exact file name,** all lower case, from the lists below. Armor and weapons use
  **dashes** (`plate-armor`); enemies use **underscores** (`armored_skeleton`).
- **Exact folder,** under `public/art/sprites/custom/`.

### Where each kind goes

| Kind | Put your file here | Size |
| --- | --- | --- |
| Body (troops and bandits) | `public/art/sprites/custom/body.png` | 192 x 288 |
| Hero body (bald, one per gender and skin) | `public/art/sprites/custom/body/<gender>-<skin>.png` | 192 x 288 |
| Hair (heroes, one per style and color) | `public/art/sprites/custom/hair/<style>-<color>.png` | 192 x 288 |
| Hero armor (no helmet or hood) | `public/art/sprites/custom/hero-armor/<id>.png` | 192 x 288 |
| Hero armor in a tier above Copper | `public/art/sprites/custom/hero-armor/tiers/<id>@<tier>.png` | 192 x 288 |
| Armor (troops and bandits) | `public/art/sprites/custom/armor/<id>.png` | 192 x 288 |
| Weapon | `public/art/sprites/custom/weapons/<id>.png` | 192 x 288 |
| Weapon in a tier above Copper | `public/art/sprites/custom/weapons/tiers/<id>@<tier>.png` | 192 x 288 |
| Enemy | `public/art/sprites/custom/enemies/<id>.png` | 192 x 96 (the dragon: 192 x 144) |
| Effect (arrows, spells, slashes) | `public/art/sprites/custom/effects/<id>.png` | depends on the effect, see section 8 |

Create the `armor`, `weapons`, `enemies`, `effects`, `body`, `hair` or `hero-armor` folder inside `custom/` if it isn't there yet.
A custom file always wins over the placeholder with the same name. You only need to make the
ones you want to replace; everything else keeps its placeholder.

### Every name you can use

**Armor** (`custom/armor/`). The last seven are never sold: bandits and pirates wear them.
The first eight are the armory's armor as troops wear it (with helmets and hoods). Heroes wear the
same eight from `custom/hero-armor/` (same names), drawn with no helmet, hood or face cover.

| File name | Who wears it |
| --- | --- |
| `chain-mail.png` | troops (heroes: `hero-armor/chain-mail.png`) |
| `cleric-robes.png` | troops (heroes: `hero-armor/cleric-robes.png`) |
| `combat-suit.png` | troops (heroes: `hero-armor/combat-suit.png`) |
| `leather-armor.png` | troops (heroes: `hero-armor/leather-armor.png`) |
| `mage-robe.png` | troops (heroes: `hero-armor/mage-robe.png`) |
| `padded-vest.png` | troops (heroes: `hero-armor/padded-vest.png`); a sailor saved in an old boarding battle is drawn in it too |
| `plate-armor.png` | troops (heroes: `hero-armor/plate-armor.png`) |
| `scholar-robes.png` | troops (heroes: `hero-armor/scholar-robes.png`) |
| `bandit-jerkin.png` | bandits (a ragged jerkin, a bandana over the face) |
| `bandit-scout-wrap.png` | bandits (a hooded scout's wrap) |
| `bandit-scrap-mail.png` | bandits (scrap mail) |
| `bandit-shadow-suit.png` | bandits (a shadow suit) |
| `pirate-deck-rags.png` | a pirate deckhand's armor layer (a striped shirt, a black bandana over the face); deckhands on deck are drawn from their own sheet, `enemies/pirate_deckhand.png` |
| `pirate-gunner-coat.png` | pirate riflemen in boarding battles (a crimson coat with a bandolier, a navy bandana over the face) |
| `pirate-garb.png` | the pirate mercenary troop. Bare-chested: this layer paints tanned skin over the body's shirt and face, so draw the skin too. |

**Weapons** (`custom/weapons/`). A weapon sheet is the same 192 x 288 size as the others, but
you only draw **idle, walk, cast and its own attack row**. Leave its other attack rows empty
(see-through): a sword never shoots, so its shoot-bow and shoot-gun rows stay blank. The attack
row is the one it fights with, so make that one look good:

| File name | Attack row | Rows to draw |
| --- | --- | --- |
| `dagger.png` | swing | idle, walk, swing, cast |
| `great-axe.png` | swing | idle, walk, swing, cast |
| `great-hammer.png` | swing (a smash, not a chop: hauled back over the shoulder, raised high over the head, swung forward, slammed onto the ground; the fight card holds frame 2 for a long beat) | idle, walk, swing, cast |
| `hand-crossbow.png` | shoot-gun | idle, walk, shoot-gun, cast |
| `holy-mace.png` | swing | idle, walk, swing, cast |
| `hunting-bow.png` | shoot-bow | idle, walk, shoot-bow, cast |
| `lance-and-shield.png` | swing (a thrust, not a chop: held up, lowered level, stabbed forward, raised back up) | idle, walk, swing, cast |
| `mortar.png` | shoot-gun | idle, walk, shoot-gun, cast |
| `musket.png` | shoot-gun | idle, walk, shoot-gun, cast |
| `oak-staff.png` | cast | idle, walk, cast |
| `parrying-knife.png` | swing | idle, walk, swing, cast |
| `short-sword.png` | swing | idle, walk, swing, cast |
| `throwing-knives.png` | swing (an overhand throw) | idle, walk, swing, cast |
| `wooden-club.png` | swing | idle, walk, swing, cast |

The same list is in [`layout.json`](layout.json) under `"weapons"` (`row` and `rows`).

**Enemies** (`custom/enemies/`):

| File name |
| --- |
| `armored_skeleton.png` |
| `automaton_archer.png` |
| `automaton_mortarman.png` |
| `automaton_rifleman.png` |
| `automaton.png` |
| `bog_slime.png` |
| `bone_hound.png` |
| `bone_priest.png` |
| `boss.png` |
| `chaos_siren.png` |
| `club_troll.png` |
| `fire_drake.png` |
| `dr_warmachine.png` (a quest villain with its own picture: a steam train with a turret cannon) |
| `dragon.png` (Naeruhn, the dragon boss: **192 x 144**, 3 rows, see section 2) |
| `giant_spider.png` |
| `golem.png` |
| `golem_guardian.png` |
| `golem_gunner.png` |
| `grave_worm.png` |
| `ice_drake.png` |
| `ice_wizard.png` |
| `lich.png` (the Lich of Ehramast, a boss) |
| `mounted_skeleton.png` |
| `mounted_troll.png` |
| `mounted_undead_knight.png` |
| `necromancer.png` |
| `navy_captain.png` (not an enemy: your default captain, who captains a ship with no hero in boarding battles: a blue officer's coat with gold epaulettes, a white cross-belt and white breeches, a black bicorne with a white cockade, a straight sword in the front hand and a pistol in the back hand; its attack row fires the pistol, then swings the sword, and it has a 3rd `walk` row. Drawn facing left like the enemies; the board flips it) |
| `pirate_captain.png` (the pirates' captain in boarding battles: a navy coat and tricorn, a cutlass in the front hand and a pistol in the back hand; its attack row fires the pistol, then swings the cutlass) |
| `navy_rifleman.png` (not an enemy: your ship's rifleman in boarding battles: a navy blue coat with white cuffs, two white crossbelts with a brass plate, white breeches, a black shako with a gold badge and white plume, short brown hair, a musket with a bayonet; its attack row aims and fires the musket, and it has a 3rd `walk` row. Drawn facing left like the enemies; the board flips it) |
| `navy_sailor.png` (not an enemy: your ship's sailor in boarding battles: a white sailor shirt with a navy square collar and neckerchief, navy trousers, a white round cap with a navy band, a moustache, a wooden club; its attack row swings the club, and it has a 3rd `walk` row. Drawn facing left like the enemies; the board flips it) |
| `pirate_rifleman.png` (a pirate rifleman in boarding battles: a faded crimson coat, a leather bandolier with powder flasks, a red bandana under a battered tricorn, a scruffy beard, a musket; its attack row aims and fires, and it has a 3rd `walk` row) |
| `pirate_deckhand.png` (a pirate deckhand in boarding battles: a torn red and white striped shirt with bare arms, a red bandana and sash, a beard and earring, patched trousers, a wooden club; its attack row swings the club, and it has a 3rd `walk` row) |
| `poison_drake.png` |
| `powder_keg.png` |
| `rock_troll.png` |
| `skeleton_archer.png` |
| `skeleton_mortarman.png` |
| `skeleton_rifleman.png` |
| `skeleton.png` |
| `spearman.png` |
| `thrall.png` (the corpses the Lich raises) |
| `troll_mortarman.png` |
| `undead_knight.png` |
| `wraith.png` |

**Hero bodies** (`custom/body/`): `male-pale.png`, `male-tan.png`, `male-brown.png`,
`female-pale.png`, `female-tan.png`, `female-brown.png`. Bald: the hair is its own sheet.

**Hair** (`custom/hair/`): `<style>-<color>.png`, every style in every color, like `ponytail-pink.png`
or `middle-part-blonde.png` (64 in all, listed in `layout.json` under `hair`). Draw the hair alone,
around the head (see `templates/hair-template.png`), and leave the face see-through.

The game's full list is in [`layout.json`](layout.json) (`armor`, `weapons`, `enemies`, `bodies`,
`hair`, `heroArmor`, and for gear tiers `tiers`, `tieredWeapons` and `tieredHeroArmor`). When a new item is added to the game, it shows up there. `heads` in it says
where the middle of the head is in every hero frame (like `hands` for the hands).

---

## 6. Step by step

### Pick an app

Any pixel art app works. Some good ones:

- **Piskel** - free, runs in your web browser at piskelapp.com, nothing to install. Good for a first try.
- **LibreSprite** - free, download and install. Works like Aseprite.
- **Pixelorama** - free, download and install.
- **Aseprite** - paid (about $20), the most popular one.

### Open the template

The easiest way: **open the template PNG itself** in your app (File > Open, or Import in Piskel).
The canvas is then already the right size.

- Body, armor or weapon sheet: open `templates/hero-template.png` (192 x 288).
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
   - **Weapon:** only the weapon, with its grip on the red dot.
   - **Enemy:** the whole enemy, facing **left**, standing on the ground line.
4. Fill every frame of every row. An empty frame shows as nothing in the game.

### Export

1. **Delete the template layer.** If you don't, the grey lines and coloured dots end up in the game.
2. Export / Save As **PNG**, at **100% (1x) scale**:
   - **Aseprite / LibreSprite:** File > Export (or Save As) and pick `.png`. Keep the scale at 100%.
   - **Pixelorama:** File > Export, PNG, scale 100%.
   - **Piskel:** Export (right-hand side) > PNG > Download.
3. Name it exactly as in the lists above, for example `plate-armor.png`.

Keep your app's own file (like `plate-armor.aseprite`) somewhere else so you can edit it later.
Only the PNG goes into the game.

### Drop it in

Put the PNG in the right folder, for example:

```
public/art/sprites/custom/armor/plate-armor.png
```

### Check it

In a terminal, in the project folder, run:

```
npm run check-sprites
```

It looks at every PNG in `custom/` and prints one line each:

- `OK     custom/armor/plate-armor.png (replaces armor/plate-armor.png)` - good to go.
- `WRONG  custom/armor/plate-armr.png is not the name of a sheet. Known armor sheets: ...` - the
  name is wrong. Rename the file to one of the names it lists.
- `WRONG  custom/armor/plate-armor.png is 384 x 576 pixels, but should be 192 x 288 ...` - the size
  is wrong. Export again at 100%, or resize the canvas.
- `WRONG  ... is not a PNG file` - export it as a PNG (renaming a JPG to `.png` doesn't count).

It ends with "All good" when everything is fine. The checker checks the name and the size;
it can't see your drawing, so also look at it in the game.

To see it in the game on your own computer, run `npm run dev` and reload the page.

### Put it on the live site

```
git add public/art/sprites/custom/armor/plate-armor.png
git commit -m "Custom plate armor sprite"
git push
```

Push to `main`. The live site rebuilds by itself after a push and then uses your sheet.

### Go back to the placeholder

Delete your file from `custom/`, then commit and push again:

```
git rm public/art/sprites/custom/armor/plate-armor.png
git commit -m "Back to the placeholder plate armor"
git push
```

---

## 7. Common mistakes

| What you see | Why | Fix |
| --- | --- | --- |
| `check-sprites` says the size is wrong (like 384 x 576 or 768 x 960) | You exported at 2x or 4x. | Export again at 100% / 1x. |
| `check-sprites` says the size is wrong (like 200 x 250) | The canvas is the wrong size. | Resize the canvas (not the picture) to the size in section 5, or start again from a template. |
| `check-sprites` says it's not the name of a sheet | A typo, a capital letter, a space, or dashes and underscores mixed up. | Copy the name exactly from the lists above. Armor and weapons use `-`, enemies use `_`. |
| Your sheet doesn't show up at all | It's in the wrong folder, or the site hasn't rebuilt yet. | Check the path in section 5. Restart `npm run dev`, or wait for the live site to finish rebuilding after the push. |
| A white (or black) box around the character | The background isn't transparent. | Erase the background so it shows the checkerboard, or start from a template, then export again. |
| Grey lines or red, blue and green dots in the game | The template layer was exported too. | Delete the template layer, then export again. |
| The edges look soft or blurry, with in-between colours | Smoothing / anti-aliasing was on, or the picture was scaled with smoothing. | Use the pencil tool, turn off anti-aliasing, and scale only with "nearest neighbour". |
| The character jumps around or slides between frames | It's not lined up with the guide in every frame. | Match the head, hands and feet to the marks in every frame, and keep the feet on y = 45. |
| The armor doesn't fit the body, or the sword floats | The layer isn't in the body's pose. | Draw over the template's pose in every frame, with the weapon grip on the red dot. |
| The wrong animation plays (walking when it should swing) | The rows are in the wrong order. | Hero rows top to bottom: idle, walk, swing, shoot-bow, shoot-gun, cast. Enemy rows: idle, attack (the dragon then breathe). |
| The hero faces left or the enemy faces right | Drawn facing the wrong way. | Flip the whole picture horizontally (look for Flip Horizontal in the Edit or Image menu), then check the hand marks again for heroes. |
| Part of the character is cut off | It crosses the edge of its 48 x 48 frame. | Keep every frame inside its own box. Anything past the edge lands in the next frame instead. |

---

## 8. Effects: arrows, spells and slashes

When someone attacks or casts in battle, a fight card pops up, and a little **effect** plays
across it: an arrow flies from the archer to the target, a Fireball flies and bursts, a Heal
glows on the one healed, a sword hit flashes a slash. Each effect is its own small sprite sheet,
and you can replace any of them the same way as the others.

### How an effect sheet is laid out

An effect sheet is **one single row** of frames (no rows for different animations).

- Each frame is a **square**. Different effects use different square sizes (16, 24, 32 or 48
  pixels), listed in the table below.
- Frames play **left to right**.
- So a sheet is **frames x size wide** and **size tall**. For example `arrow.png` has 4 frames of
  24 x 24, so it's **96 x 24** pixels.

How it plays depends on the effect (the "How it plays" column):

- **flies:** the frames loop over and over while it flies from the one acting (on the left of the
  card) to each target (on the right). **Draw it pointing right**, the way it flies. The game
  turns it to aim at the target and, for a miss, lets it fly on past.
- **lobbed high:** like flies, but it goes up in an arc. Draw it pointing right too; the game tilts it.
- **once, on each target / on the shooter / on the one acting:** the frames play **once**, start
  to end, centred on that fighter, then it's gone. Make frame 1 the start (a spark) and frame 4
  the end (fading smoke, a last twinkle).
- **stretched across:** Lightning, Dr Warmachine's flamethrower and the dragon's breath. Draw it **from the left edge to the right edge** of
  the frame, through the middle. The game stretches the frame across the whole gap from the
  caster to the target (wider only, not taller), and loops the frames so it crackles.

Effects are drawn at the **same pixel size as the fighters**: one pixel of a 48 x 48 effect is
as big as one pixel of a hero. So a 48 x 48 explosion is about as big as a whole hero, and a
16 x 16 bullet is a third of one. Keep the middle of the effect in the middle of the frame
(for "flies" effects, the tip can point at the right edge).

### Every effect

Put your file at `public/art/sprites/custom/effects/<name>` (make the `effects` folder inside
`custom/` if it isn't there).

| File name | Frame size | Frames | **Sheet size** | How it plays | What it's for |
| --- | --- | --- | --- | --- | --- |
| `arrow.png` | 24 x 24 | 4 | **96 x 24** | flies | A bow's arrow (heroes with a hunting bow, skeleton archers). |
| `crossbow-bolt.png` | 16 x 16 | 4 | **64 x 16** | flies | A hand crossbow's bolt. |
| `bullet.png` | 16 x 16 | 4 | **64 x 16** | flies | A musket ball (heroes with a musket, skeleton riflemen). Very fast. |
| `muzzle-flash.png` | 16 x 16 | 4 | **64 x 16** | once, at the shooter | The flash out of the musket barrel as the bullet leaves. |
| `mortar-shell.png` | 16 x 16 | 4 | **64 x 16** | flies (lobbed high) | A mortar shell. When it lands, `blast` plays. |
| `throwing-knife.png` | 16 x 16 | 4 | **64 x 16** | flies | A thrown knife, spinning. |
| `rock.png` | 16 x 16 | 4 | **64 x 16** | flies (lobbed high) | The rock troll's boulder. |
| `firebolt.png` | 24 x 24 | 4 | **96 x 24** | flies | The Firebolt spell. |
| `fireball.png` | 24 x 24 | 4 | **96 x 24** | flies | The Fireball spell. When it lands, `fireball-burst` plays. |
| `fireball-burst.png` | 48 x 48 | 4 | **192 x 48** | once, on each target | Fireball's explosion. |
| `lightning.png` | 32 x 32 | 4 | **128 x 32** | stretched across | Lightning Bolt. Draw it edge to edge, left to right: the game stretches it from the caster to the target. |
| `ice.png` | 16 x 16 | 4 | **64 x 16** | flies | The ice wizard's ice shard (and Ice Wall). |
| `heal.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | The Heal and Greater Heal miracles (and a bog slime regenerating). |
| `barrier.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | The Barrier miracle: a shield of light around the target. |
| `haste.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | The Haste miracle: speed lines. |
| `revive.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | The Revive miracle: rising light. |
| `determination.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | The Determination miracle: a speech bubble whose "..." dots appear one by one. |
| `dark-orb.png` | 16 x 16 | 4 | **64 x 16** | flies | The necromancer's and the Lich's attack. A wraith's life drain sends it the other way, from each hero back to the wraith. |
| `holy-flash.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | The bone priest's blow. |
| `slash.png` | 24 x 24 | 4 | **96 x 24** | once, on each target | Every melee hit: swords, axes, clubs, claws, the boss. |
| `blast.png` | 48 x 48 | 4 | **192 x 48** | once, on the one acting | A powder keg blowing up (and a mortar shell landing). |
| `flame-bite.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | A fire drake's bite: jaws snap shut, then a burst of fire. |
| `frost-bite.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | An ice drake's bite: jaws snap shut, then ice shards. |
| `venom-bite.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | A poison drake's bite: jaws snap shut, then a splash of venom. |
| `cannon-shell.png` | 24 x 24 | 4 | **96 x 24** | flies | Dr Warmachine's cannonball. `muzzle-flash` plays as it leaves, `blast` where it lands. |
| `flame-jet.png` | 32 x 32 | 4 | **128 x 32** | stretched across | Dr Warmachine's flamethrower. Draw it edge to edge, thin at the left (the nozzle) and wide at the right. |
| `claw-swipe.png` | 24 x 24 | 4 | **96 x 24** | once, on each target | The dragon's claws: three red streaks raked across. |
| `flame-breath.png` | 32 x 32 | 4 | **128 x 32** | stretched across | The dragon's flame breath. Draw it edge to edge, narrow at the left (the jaws) and wide at the right. `fireball-burst` plays on each hero it burns. |
| `hammer-impact.png` | 48 x 48 | 4 | **192 x 48** | once, on each target | The great hammer landing: a flash, cracks along the ground and a burst of dust. Draw it low in the frame (the bottom rows are the target's feet). |

The same list (with every frame size and frame count) is in [`layout.json`](layout.json) under
`"effects"`. The drawn placeholders are in [`effects/`](effects/): open one to paint over, it's
already the right size.

### Effect rules

Everything in section 5 still holds (PNG, see-through background, hard pixels, exact name,
export at 100%), with two differences:

- **The size is the effect's own,** from the table: frames x size wide, size tall. Not 192 wide.
- **No outline needed.** Glows, fire and sparks usually look better without the dark outline the
  characters have. Solid things (an arrow, a knife, a rock) look better with one.

`npm run check-sprites` checks effect sheets too. If the size is wrong it says what it should be,
for example `WRONG  custom/effects/arrow.png is 192 x 48 pixels, but should be 96 x 24 (4 frames of 24 across, 1 row)`.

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
  (its rules in `scripts/custom-sprites/checkSheet.mjs`).
- The effect sheets are drawn by the same script from `scripts/sprites/effects/` (one file each:
  `id`, `frames`, `size` and `draw(canvas, frame)`). Which effect a weapon, enemy or spell uses, and
  every effect's timing, is in `src/config/effects.ts`; `src/battle/scenes/sceneEffects.ts` picks it and
  `src/ui/battle/effects/SceneEffect.tsx` plays it over the fight card.
- The templates are drawn by `scripts/draw-sprite-templates.mjs` from the same poses and from
  `layout.json` (run `node scripts/draw-sprite-templates.mjs`; `draw-sprite-sheets.mjs` runs it at the end).
  The marks (`templates.mjs`), the big labelled guides (`guides.mjs`) and the per-enemy and per-effect
  templates are in `scripts/sprite-templates/`; the PNG writer every script shares is `scripts/png.mjs`.
  A test fails if any enemy, effect, weapon, hero look or tier sheet has no template of the right size.
- If the frame size, the rows or the poses ever change, redraw every sheet and the templates,
  and update this page.
