# Redo the art: every file, size and place

**Start here** if you want to swap the game's pictures for your own drawings. This page lists
**every picture the game shows**: its exact file name, its exact size in pixels, how it's cut into
frames, which way it faces, where to put your version, which template to start from, and where to
look at it in the game. You never have to touch the code.

Every number on this page was read from the files themselves and from
[`sprites/layout.json`](sprites/layout.json) (the file the game uses to cut sheets into frames).

The other two pages:

- [`sprites/README.md`](sprites/README.md): **how to draw** a sprite sheet: the poses, where the
  hands, feet and head go in every frame, the template marks, and which buttons to press in Piskel,
  Aseprite, LibreSprite or Pixelorama.
- [`sprites/ANIMATION.md`](sprites/ANIMATION.md): **how the code** behind the moving pictures works.

---

## The 30-second version

There are five ways a picture gets swapped, depending on what it is:

| What | How you swap it | Gets drawn over by a script? |
| --- | --- | --- |
| **Anything that moves** (heroes, unique heroes like Noelani, Vairess and Penelope, hair, armor, weapons, troops, bandits, enemies, bosses, captains, sailors, arrows, spells, slashes) | Save a PNG at `public/art/sprites/custom/<same path as the sheet>`. Yours wins by itself. | **Never.** `custom/` is yours; no script writes there. |
| **Dialogue portraits** (the big picture of whoever is talking in a story scene, like Noelani's, Vairess's or Penelope's) | Save a PNG at `public/art/portraits/custom/<id>.png`. Yours wins by itself. | **Never.** |
| **Screen backgrounds** (the scene behind each tab) | Save a PNG at `public/art/backgrounds/custom/<screen>.png`. | **Never.** |
| **Quest event pictures** | Save your PNG **over** `public/art/events/<name>.png`. | **Yes**, `node scripts/draw-event-art.mjs` would draw over it. Keep a copy. |
| **Every other still picture** (ships, buildings, map, icons, tiles, gear pictures...) | They're SVG files. Draw a PNG at the size listed, then run `npm run png-to-svg -- <your.png> <the .svg>`. | **Yes**, that picture's drawing script would draw over it. Keep your PNG and run the command again. |

Then:

1. Run `npm run check-sprites` (checks sprite sheets, backgrounds and dialogue portraits). Fix anything it calls WRONG.
2. Run `npm run dev`, open the page it prints, and look at it in the game (each table below says where).
3. Commit and push. The live site rebuilds by itself and uses your picture.

---

## 1. The rules every picture follows

| Rule | Exactly |
| --- | --- |
| File type | **PNG.** Not JPG, not GIF, not `.aseprite` or `.piskel`. Renaming a `.jpg` to `.png` doesn't make it a PNG: use your app's Export and pick PNG. |
| Colour | **8-bit RGBA** (red, green, blue and see-through). Every drawn picture in the game is. Apps pick this by themselves when the background is see-through. |
| Background | **See-through** (the checkerboard in your app), never white or black. The only pictures that fill their whole box are the screen backgrounds, the event pictures and the battle tiles. |
| Pixels | **Hard pixels.** Pencil tool, anti-aliasing off. Scale only with "nearest neighbour". |
| Size | **Exactly the size in the tables.** Export at **100% / 1x**. A picture exported at 2x is twice too big. (Backgrounds are the one exception: any 16:9 size.) |
| Name | **Exactly the name in the tables**, all lower case. Watch dashes and underscores: armor and weapons use dashes (`plate-armor`), enemies underscores (`armored_skeleton`). Item icons are the one place with capitals (`holyWater.svg`, `manaPotion.svg`). |
| Folder | **Exactly the folder in the tables.** Make the folder if it isn't there yet (`custom/` has none until you add them). |

Paths on this page start at `public/art/`. So `sprites/custom/enemies/lich.png` means
`public/art/sprites/custom/enemies/lich.png` in the project.

---

## 2. Moving pictures: the sprite sheets

A **sprite sheet** is one PNG with every frame of a character in a grid: **one row per animation,
4 frames across**, played left to right and looped (about 5 frames a second: one loop of a row is
800 ms). Every frame of every character sheet is a **48 x 48** square, so every character sheet is
**192 pixels wide** (4 x 48). [`sprites/README.md`](sprites/README.md) explains how to draw one.

Heroes, troops and bandits are **layers stacked on top of each other** (body, then armor, then hair,
then weapon), so every layer must be drawn in the same pose, frame by frame. The templates show the
pose. Enemies are **one whole picture per frame**, nothing stacked.

### 2.1 Every kind of sheet

All of these are **PNG, 8-bit RGBA, see-through background**. "Drop yours at" is under
`public/art/`. The template is in `public/art/sprites/templates/` at **the same path as the sheet**
(the only exception is hair: one template per style, not per colour).

| Kind | The game's sheet(s) | Sheet size | Frame | Frames per row | Rows, top to bottom | Drop yours at | Start from template | Faces | See it in the game |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Troop and bandit body** (a plain person every garrison troop and bandit is built on) | `sprites/body.png` | 192 x 288 | 48 x 48 | 4 | 6: `idle`, `walk`, `swing`, `shoot-bow`, `shoot-gun`, `cast` | `sprites/custom/body.png` | `templates/body.png` (guide: `templates/hero-template-guide.png`) | right | Info > Animations > Body; any garrison or bandit fight |
| **Hero body** (bald, a man's or a woman's face, one per skin tone) | `sprites/body/<gender>-<skin>.png`, 6 files: `male-pale`, `male-tan`, `male-brown`, `female-pale`, `female-tan`, `female-brown` | 192 x 288 | 48 x 48 | 4 | the same 6 | `sprites/custom/body/<gender>-<skin>.png` | `templates/body/<gender>-<skin>.png` (guide: `templates/hero-template-guide.png`) | right | Info > Animations > Hero bodies; Info > Hero looks; the Inn and Barracks cards and every round hero portrait |
| **Hair** (heroes only, sits on top of the hero armor) | `sprites/hair/<style>-<color>.png`, 64 files: 8 styles (`short`, `spiky`, `flattop`, `ponytail`, `braid`, `bob`, `middle-part`, `long`) x 8 colours (`pink`, `teal`, `blue`, `red`, `brown`, `black`, `white`, `blonde`), like `ponytail-pink.png` | 192 x 288 | 48 x 48 | 4 | the same 6 | `sprites/custom/hair/<style>-<color>.png` | `templates/hair/<style>.png` (one per style; draw each colour as its own file), or the plain `templates/hair-template.png` (guide: `templates/hair-template-guide.png`) | right | Info > Hero looks (every style in every colour); Info > Animations > Hair |
| **Hero armor, Copper** (no helmet, hood or face cover, so the face and hair show) | `sprites/hero-armor/<id>.png`, 8 files: `chain-mail`, `cleric-robes`, `combat-suit`, `leather-armor`, `mage-robe`, `padded-vest`, `plate-armor`, `scholar-robes` | 192 x 288 | 48 x 48 | 4 | the same 6 | `sprites/custom/hero-armor/<id>.png` | `templates/hero-armor/<id>.png` | right | Info > Animations > Hero armor; a hero wearing it anywhere |
| **Hero armor, tiers above Copper** (only the metal trim, buckles and gems change) | `sprites/hero-armor/tiers/<id>@<tier>.png`, 144 files: the 8 armors above x the 18 tiers (list below), like `plate-armor@sapphire.png` | 192 x 288 | 48 x 48 | 4 | the same 6 | `sprites/custom/hero-armor/tiers/<id>@<tier>.png` | `templates/hero-armor/tiers/<id>@<tier>.png` | right | a hero wearing that tier (buy it in the Armory with that tier picked) |
| **Troop and bandit armor** (helmets and hoods included) | `sprites/armor/<id>.png`, 15 files (list below) | 192 x 288 | 48 x 48 | 4 | the same 6 | `sprites/custom/armor/<id>.png` | `templates/armor/<id>.png` | right | Info > Animations > Armor; garrison troops and bandits in battle |
| **Weapon, Copper** (everyone holds the same weapon sheets) | `sprites/weapons/<id>.png`, 14 files (list below) | 192 x 288 | 48 x 48 | 4 | the same 6, but you only draw `idle`, `walk`, `cast` and its own attack row (the table below says which); leave the others see-through | `sprites/custom/weapons/<id>.png` | `templates/weapons/<id>.png` | right | Info > Animations > Weapons; Info > Battle playground |
| **Weapon, tiers above Copper** (only tips and edges change; gem tiers add small gems) | `sprites/weapons/tiers/<id>@<tier>.png`, 234 files: every weapon but the `wooden-club` (13) x the 18 tiers | 192 x 288 | 48 x 48 | 4 | the same as its Copper sheet | `sprites/custom/weapons/tiers/<id>@<tier>.png` | `templates/weapons/tiers/<id>@<tier>.png` | right | a hero holding that tier |
| **Enemy** (one whole picture per frame) | `sprites/enemies/<id>.png`: 44 sheets (list below), 38 of them this size; the six with a 3rd row are in the rows below | 192 x 96 | 48 x 48 | 4 | 2: `idle`, `attack` | `sprites/custom/enemies/<id>.png` | `templates/enemies/<id>.png` (or the plain `templates/enemy-template.png`; guide: `templates/enemy-template-guide.png`) | **left** | Info > Animations > Enemies; Info > Battle playground (add it under enemies) |
| **Boss** (the plain bosses are enemy sheets like the rest: `boss`, `lich`, `dr_warmachine`) | `sprites/enemies/boss.png`, `lich.png`, `dr_warmachine.png` | 192 x 96 | 48 x 48 | 4 | 2: `idle`, `attack` | `sprites/custom/enemies/<id>.png` | `templates/enemies/<id>.png` | **left** | Info > Animations > Enemies; Info > Battle playground (pick it as the boss) |
| **Dragon boss** (Naeruhn) | `sprites/enemies/dragon.png` | **192 x 144** | 48 x 48 | 4 | **3**: `idle`, `attack` (its claws), `breathe` (rearing back, then fire from its jaws) | `sprites/custom/enemies/dragon.png` | `templates/enemies/dragon.png` | **left** | Info > Animations > Enemies; Info > Battle playground (pick it as the boss) |
| **Default captain** (your captain on a ship with no hero, in boarding battles) | `sprites/enemies/navy_captain.png` | **192 x 144** | 48 x 48 | 4 | **3**: `idle`, `attack` (fires the pistol, then swings the sword), `walk` | `sprites/custom/enemies/navy_captain.png` | `templates/enemies/navy_captain.png` | **left** (on your side, the board flips it) | a boarding battle: Info > Battle playground > Naval battle, then board a ship |
| **Navy rifleman and sailor** (your men on deck) | `sprites/enemies/navy_rifleman.png`, `navy_sailor.png` | **192 x 144** | 48 x 48 | 4 | **3**: `idle`, `attack`, `walk` | `sprites/custom/enemies/<id>.png` | `templates/enemies/<id>.png` | **left** (the board flips them) | a boarding battle |
| **Pirate rifleman and deckhand** (the pirates on deck) | `sprites/enemies/pirate_rifleman.png`, `pirate_deckhand.png` | **192 x 144** | 48 x 48 | 4 | **3**: `idle`, `attack`, `walk` | `sprites/custom/enemies/<id>.png` | `templates/enemies/<id>.png` | **left** | a boarding battle |
| **Pirate captain** | `sprites/enemies/pirate_captain.png` | 192 x 96 | 48 x 48 | 4 | 2: `idle`, `attack` (pistol, then cutlass) | `sprites/custom/enemies/pirate_captain.png` | `templates/enemies/pirate_captain.png` | **left** | a boarding battle |
| **Unique hero** (a hero with her own look, gear and quests, like Noelani: one whole picture per frame, nothing stacked, see 2.6) | `sprites/unique/<id>.png`, 3 files now: `noelani`, `vairess`, `penelope` | 192 x 288 | 48 x 48 | 4 | the same 6 as a hero (`idle`, `walk`, `swing`, `shoot-bow`, `shoot-gun`, `cast`) | `sprites/custom/unique/<id>.png` | `templates/unique/<id>.png` | right | Info > Animations > Unique heroes; her quest on the Quest board |
| **Unique hero in battle** (her battle sheet, used only on the battle board and fight cards, like Noelani riding her brown horse; see 2.6) | `sprites/unique/noelani-mounted.png` | **256 x 192** | **64 x 64** | 4 | **3**: `idle`, `walk`, `shoot` | `sprites/custom/unique/noelani-mounted.png` | `templates/unique/noelani-mounted.png` | right | Info > Animations > Unique heroes ("Noelani in battle"); Info > Previews > Unique heroes (admins only); any battle she's in |
| **Penelope in battle** (her battle sheet, with the club twice her height; see 2.6) | `sprites/unique/penelope-battle.png` | **704 x 880** | **176 x 176** | 4 | **5**: `idle`, `walk`, `smash`, `bodyguard`, `cast` | `sprites/custom/unique/penelope-battle.png` | `templates/unique/penelope-battle.png` | right | Info > Animations > Unique heroes ("Penelope in battle"); Info > Previews > Unique heroes (admins only); any battle she's in |
| **Effect** (arrows, bullets, spells, slashes, bites: one row, no animations to pick from) | `sprites/effects/<id>.png`, 33 files (table in 2.4) | its own: **frames x size wide, size tall**, like `arrow.png` 96 x 24 | 16, 24, 32 or 48 square (table in 2.4) | 4 (`blink` has 6) | **1** row | `sprites/custom/effects/<id>.png` | `templates/effects/<id>.png` (or a blank `templates/effect-16.png`, `effect-24.png`, `effect-32.png`, `effect-48.png`) | flying ones point **right** | Info > Animations > Effects; any fight card |

Which way they face: draw each sheet facing **one** way only. Heroes, troops, bandits and their
layers face **right**. Every sheet in `enemies/` (captains and sailors too) faces **left**. The game
mirrors a picture when the unit turns the other way; you never draw both.

### 2.2 The rows

Every hero, troop and bandit layer (body, hero body, hair, armor, hero armor, weapons and their
tiers) has the same **6 rows, 48 pixels each, in this order**:

| Row | Pixels from the top | Name | What plays it |
| --- | --- | --- | --- |
| 1 | 0 to 47 | `idle` | standing still, breathing |
| 2 | 48 to 95 | `walk` | walking across the board |
| 3 | 96 to 143 | `swing` | every melee attack (and throwing knives) |
| 4 | 144 to 191 | `shoot-bow` | the hunting bow |
| 5 | 192 to 239 | `shoot-gun` | the musket, hand crossbow and mortar |
| 6 | 240 to 287 | `cast` | spells and miracles |

Enemy sheets have **2 rows**: `idle` (0 to 47) and `attack` (48 to 95). The six 192 x 144 sheets
have a 3rd row (96 to 143): `breathe` for the dragon, `walk` for `navy_captain`, `navy_rifleman`,
`navy_sailor`, `pirate_rifleman` and `pirate_deckhand`.

The 4 frames sit at 0 to 47, 48 to 95, 96 to 143 and 144 to 191 pixels from the left.
Where the head, hands and feet go in every single frame is in
[`sprites/README.md`, section 4](sprites/README.md#4-where-things-sit-in-a-hero-frame).

### 2.3 Every file name

#### Tier names

`bronze`, `silver`, `gold`, `onyx`, `amethyst`, `citrine`, `garnet`, `peridot`, `topaz`,
`aquamarine`, `opal`, `tanzanite`, `sapphire`, `emerald`, `ruby`, `diamond`, `alexandrite`,
`redDiamond` (18, in order; note the capital D). Copper has no tier name: it's the plain sheet
(`weapons/dagger.png`). Every other tier sits in a `tiers/` folder beside it, named
`<id>@<tier>.png` (`weapons/tiers/dagger@sapphire.png`). Troop armor (`armor/`) has no tiers.

#### Armor names

In `sprites/custom/armor/` (troops and bandits) and `sprites/custom/hero-armor/` (heroes). The last seven are never sold: bandits and pirates wear them.
The first eight are the armory's armor as troops wear it (with helmets and hoods). Heroes wear the
same eight from `sprites/custom/hero-armor/` (same names), drawn with no helmet, hood or face cover.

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
| `pirate-deck-rags.png` | the pirate deckhand's outfit layer (a striped shirt, a black bandana over the face). In battle a deckhand is always drawn from its own sheet, `enemies/pirate_deckhand.png`, so redraw that one for what you see |
| `pirate-gunner-coat.png` | the pirate rifleman's outfit layer (a crimson coat with a bandolier, a navy bandana over the face). In battle a pirate rifleman is always drawn from its own sheet, `enemies/pirate_rifleman.png`, so redraw that one for what you see |
| `pirate-garb.png` | the pirate mercenary troop. Bare-chested: this layer paints tanned skin over the body's shirt and face, so draw the skin too. |

#### Weapon names

In `sprites/custom/weapons/`. A weapon sheet is the same 192 x 288 size as the others, but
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

The same list is in [`sprites/layout.json`](sprites/layout.json) under `"weapons"` (`row` and `rows`).

#### Enemy names

In `sprites/custom/enemies/`. Every one is **192 x 96** except the six with a 3rd row, which are **192 x 144**: `dragon`, `navy_captain`, `navy_rifleman`, `navy_sailor`, `pirate_rifleman`, `pirate_deckhand`.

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
| `dragon.png` (Naeruhn, the dragon boss: **192 x 144**, 3 rows, the 3rd is `breathe`) |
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

The game's own lists are in [`sprites/layout.json`](sprites/layout.json) (`armor`, `weapons`,
`enemies`, `effects`, `bodies`, `hair`, `heroArmor`, `tiers`, `tieredWeapons`, `tieredHeroArmor`).
When something new is added to the game, it shows up there first.

### 2.4 Effects: arrows, spells and slashes

An effect sheet is **one row of square frames** (4 of them, but 6 for `blink`), played left to right. Its
frame size is its own (16, 24, 32 or 48), so the sheet is **frames x size wide and size tall**. Effects are drawn at the same
pixel size as the fighters: a 48 x 48 explosion is as big as a whole hero. PNG, 8-bit RGBA,
see-through. Drop yours at `sprites/custom/effects/<file name>`; start from
`templates/effects/<file name>`.

How it plays:

- **flies:** loops while it flies from the one acting (left of the fight card) to each target
  (right). Draw it **pointing right**; the game turns it to aim.
- **flies (lobbed high):** the same, along a high arc.
- **once, on each target / at the shooter / on the one acting:** plays its frames once, centred on
  that fighter. Frame 1 is the start (a spark), the last frame the end (fading smoke).
- **stretched across:** drawn from the left edge to the right edge of the frame, through the
  middle; the game stretches it (wider only) across the whole gap, and loops it.

[`sprites/README.md`, section 6](sprites/README.md#6-drawing-effects) has
more on drawing them.

| File name | Frame size | Frames | **Sheet size** | How it plays | What it's for |
| --- | --- | --- | --- | --- | --- |
| `arrow.png` | 24 x 24 | 4 | **96 x 24** | flies | A bow's arrow (heroes with a hunting bow, skeleton, bandit and automaton archers). |
| `crossbow-bolt.png` | 16 x 16 | 4 | **64 x 16** | flies | A hand crossbow's bolt. |
| `bullet.png` | 16 x 16 | 4 | **64 x 16** | flies | A musket ball (heroes with a musket, skeleton and automaton riflemen, bandit musketeers). Very fast. |
| `muzzle-flash.png` | 16 x 16 | 4 | **64 x 16** | once, at the shooter | The flash out of the musket barrel as the bullet leaves. |
| `mortar-shell.png` | 16 x 16 | 4 | **64 x 16** | flies (lobbed high) | A mortar shell (heroes with a mortar, skeleton, troll and automaton mortarmen). When it lands, `blast` plays. |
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
| `fairydust.png` | 32 x 32 | 4 | **128 x 32** | once, on each target | Vairess's Fairydust talent: a see-through pink haze with glittering pink, gold and white dust falling through it. |
| `sparkleshield.png` | 32 x 32 | 4 | **128 x 32** | once, on the one acting | Vairess's Sparkleshield talent: a see-through pink bubble with a bright rim and little gold stars circling it. |
| `blink.png` | 32 x 32 | **6** | **192 x 32** | once, on the one acting | Vairess's Blink talent: frames 1 to 3 she pops out (a ring of sparkles squeezes in to a point), frames 4 to 6 she pops in (a flash, then a ring bursting outward and fading). |
| `faeTrick.png` | 32 x 32 | 4 | **128 x 32** | once, on the one acting | Vairess's Fae trick talent: see-through pastel bands of light rippling up over her, with twinkles. It plays again when it turns a hit that would kill her into a dodge. |

Which effect each weapon, enemy and spell uses, and how long each takes, is in
[`src/config/effects.ts`](../../src/config/effects.ts).

### 2.5 The templates

Every template is a see-through PNG of **exactly the sheet's size**, with faint guides (frame
edges, ground line, hands and feet, head) and, for the one-per-sheet templates, **the current
drawing faint underneath** to trace over. Open it in your app, draw on a new layer above it, then
hide or delete the template layer before you export. All of them are in
[`sprites/templates/`](sprites/templates/):

| Template | Size | For |
| --- | --- | --- |
| `hero-template.png` | 192 x 288 | Any hero, troop or bandit layer, blank (marks only). |
| `hero-template-guide.png` | 920 x 1408 | The same marks 4 times bigger, labelled. Keep it open beside your drawing. |
| `hair-template.png`, `hair-template-guide.png` | 192 x 288, 920 x 1408 | The hero marks plus the head outline, its middle and the eye spot hair must never cover. |
| `enemy-template.png`, `enemy-template-guide.png` | 192 x 96, 920 x 592 | A blank 2-row enemy sheet, and its labelled guide. |
| `effect-16.png`, `effect-24.png`, `effect-32.png`, `effect-48.png` | 64 x 16, 96 x 24, 128 x 32, 192 x 48 | A blank effect sheet of each frame size. |
| `effect-32-6-frames.png` | 192 x 32 | A blank 6-frame effect sheet of 32 x 32 frames (for `blink.png`). |
| `body.png` | 192 x 288 | The troops' body, faint underneath. |
| `body/<gender>-<skin>.png` | 192 x 288 | One per hero body (6). |
| `hair/<style>.png` | 192 x 288 | One per hair style (8). |
| `hero-armor/<id>.png`, `hero-armor/tiers/<id>@<tier>.png` | 192 x 288 | One per hero armor (8) and per tier sheet (144). |
| `armor/<id>.png` | 192 x 288 | One per troop and bandit armor (15). |
| `weapons/<id>.png`, `weapons/tiers/<id>@<tier>.png` | 192 x 288 | One per weapon (14) and per tier sheet (234). |
| `enemies/<id>.png` | 192 x 96, or 192 x 144 for the six with a 3rd row | One per enemy sheet (44), with each row's name written in its first frame. |
| `effects/<id>.png` | that effect's sheet size | One per effect (33). |
| `unique/<id>.png` | 192 x 288 | One per unique hero (3: `noelani`, `vairess`, `penelope`), her sheet faint underneath. |
| `unique/noelani-mounted.png` | 256 x 192 | Noelani's battle sheet (on her horse), faint underneath, each row's name in its first frame, the ground line 2 pixels above the bottom of each frame. |
| `unique/penelope-battle.png` | 704 x 880 | Penelope's battle sheet (her club twice her height), the same way. |

The dialogue portraits' templates are beside the portraits, not in `sprites/templates/`: see 2.6.

The templates are drawn by `node scripts/draw-sprite-sheets.mjs` (which runs
`scripts/draw-sprite-templates.mjs` at the end), so they always match the game. A test fails if a
sheet has no template of the right size.

### 2.6 Unique heroes (Noelani, Vairess, Penelope) and the dialogue portraits

A **unique hero** (see `src/config/uniqueHeroes.ts`) has her own look, gear, abilities and quests.
The first one is **Noelani**: long blue hair (spiky on top, gentle waves down her back), a
sleeveless red crop top, baggy white pants and a
pistol in each hand. She has **three pictures**, and you can redo any of them: her standing sheet
(everywhere outside battle), her battle sheet (riding a brown horse, only in battle) and her
dialogue portrait.

#### Her standing sprite sheet (cards, round portraits and Info: everywhere outside battle)

| Thing | Exactly |
| --- | --- |
| The game's file | `public/art/sprites/unique/noelani.png` |
| Drop yours at | `public/art/sprites/custom/unique/noelani.png` (make the `custom/unique` folder) |
| Start from | `public/art/sprites/templates/unique/noelani.png` (her current sheet faint underneath) |
| Size | **192 x 288** pixels: 4 frames across, 6 rows down, each frame **48 x 48** |
| Type | PNG, 8-bit RGBA, see-through background |
| Rows, top to bottom | `idle`, `walk`, `swing`, `shoot-bow`, `shoot-gun`, `cast` (pixels from the top: 0, 48, 96, 144, 192, 240) |
| Faces | **right** (the game mirrors her when she walks left) |
| What's in it | **all of her in one picture**: body, face, hair, outfit and **both pistols**. Nothing is stacked on top of her, so don't leave the pistols out. |
| Which rows matter most | `shoot-gun` is her attack: **both arms out**, frame 1 bringing both pistols up, frame 2 aiming, frame 3 the front pistol fires, frame 4 the back pistol fires. `idle` and `walk` play all the time. `shoot-bow` is never used (she has no bow): copy `shoot-gun` into it. `swing` and `cast` are barely used: anything that looks like her with both pistols is fine. |
| Where her head goes | the same spot as every hero (the middle of the head at x 24, y 13 in each frame, 1 lower in idle frames 3 and 4), because her **round portrait** is cut from her first `idle` frame: the 30 x 30 square from x 9 to 38 and y 0 to 29. |
| Feet | on y = 45 in every frame, like everyone. |
| Note | Her two shooting rows don't follow the template's red and blue hand dots (those are for one gun at the shoulder): follow her own faint drawing instead. |
| In battle | not used on the battle board or fight cards: her battle sheet below is (n: "use her like regular standing portrait thing for most things EXCEPT in battle she should be riding a brown horse"). Her round portrait in the battle's unit info is still cut from this sheet. Its rows still matter for a unique hero with no battle sheet. |

#### Her battle sprite sheet (riding a brown horse: the battle board and fight cards only)

| Thing | Exactly |
| --- | --- |
| The game's file | `public/art/sprites/unique/noelani-mounted.png` (drawn by `scripts/sprites/unique/noelani-mounted.mjs`, the horse in `scripts/sprites/unique/parts/brownHorse.mjs`) |
| Drop yours at | `public/art/sprites/custom/unique/noelani-mounted.png` |
| Start from | `public/art/sprites/templates/unique/noelani-mounted.png` (her current battle sheet faint underneath) |
| Size | **256 x 192** pixels: 4 frames across, 3 rows down, each frame **64 x 64** (bigger than a hero's 48, to fit a horse) |
| Type | PNG, 8-bit RGBA, see-through background |
| Rows, top to bottom | `idle` (0 to 63), `walk` (64 to 127), `shoot` (128 to 191). No `swing` or `cast`: she never swings or casts (a row the sheet doesn't have shows `idle`). |
| Faces | **right** (the game mirrors her when she rides left) |
| What's in it | **all of it in one picture**: Noelani (same face, hair, outfit, pistols) sitting on a brown horse. |
| `idle` | the horse breathing (barrel swelling, head dipping a pixel) and swishing its tail; her with the reins in her front hand. |
| `walk` | a trot: the legs in diagonal pairs, the horse springing up a pixel as each pair pushes off, her bobbing in the saddle. |
| `shoot` | her attack. Frame 1 the horse starts to rear, frame 2 it's up, turned a little to its left (a touch shorter front to back) with its front legs pawing and she raises her pistol, frame 3 **she fires** (muzzle flash, the pistol kicks up), frame 4 the horse comes back down. |
| Hooves | on **y = 61** in every frame (the template's ground line is y = 62): 2 pixels above the bottom, like a hero's feet on y = 45 of 48. |
| How the game places it | the 64 x 64 frame is drawn a third bigger than a hero's 48 x 48 frame and stood on the same spot (the bottom middle of the tile), so its pixels are the same size as everyone's; the horse spills over the tiles beside and above hers. Keep the horse and her roughly in the middle (x 32) so she stands on her own tile. |
| Which sheet it is | `src/config/uniqueHeroes.ts` names it: `battleSheet: { id: 'noelani-mounted', attackRow: 'shoot' }`. Its frame size and rows are in `layout.json` under `battleSheets`. |

#### Her dialogue portrait (the story scenes, beside the text box)

| Thing | Exactly |
| --- | --- |
| The game's file | `public/art/portraits/noelani.png` |
| Drop yours at | `public/art/portraits/custom/noelani.png` (the `custom` folder is already there) |
| Start from | `public/art/portraits/templates/noelani.png` (her current portrait faint underneath), or the blank `public/art/portraits/templates/portrait-template.png` |
| Size | **96 x 144** pixels (the game shows it bigger, 192 pixels tall, with hard pixel edges) |
| Type | PNG, 8-bit RGBA, see-through background |
| Frames | **one** picture, no animation |
| Faces | **right**. Don't draw a left-facing one: when she talks from the right side of the screen the game flips it by itself, so she always looks in toward the middle. |
| What's in it now | for now just **her battle sprite, 3 times bigger** (n: "just use a bigger version of her sprite but keep it its own image so it can be replaced later easier"): the middle 32 x 48 of her sheet's first `idle` frame (x 8 to 39), each pixel made a 3 x 3 block. `node scripts/draw-sprite-sheets.mjs` draws her sheet first and then makes the portrait from it, so it follows any change to her sprite. A hand-drawn sheet in `sprites/custom/` does **not** change it: drop a portrait here too. |
| What yours can be | anything that fits 96 x 144: her whole body like now, or a bigger head and shoulders. |
| The template's dotted lines | across, from the top: the top of the head (y 3), the eyes (y 33), the chin (y 57), the shoulders (y 66), where her sprite's are; down the middle (x 48). Keep a new character's head on the same lines so everyone in a scene is the same size. |

#### Vairess (the fairy): one sheet and her portrait

The second unique hero is **Vairess**, a small fairy (n): long pink hair, see-through teal
butterfly wings, a green leaf tunic and shorts, and glowing gauntlets. She has **two pictures**:
one sprite sheet, used everywhere (in battle too: she has no battle sheet), and her portrait.

| Thing | Exactly |
| --- | --- |
| The game's file | `public/art/sprites/unique/vairess.png` (drawn by `scripts/sprites/unique/vairess.mjs`, her parts in `scripts/sprites/unique/parts/vairess*.mjs`) |
| Drop yours at | `public/art/sprites/custom/unique/vairess.png` |
| Start from | `public/art/sprites/templates/unique/vairess.png` (her current sheet faint underneath) |
| Size | **192 x 288** pixels: 4 frames across, 6 rows down, each frame **48 x 48**, like a hero's |
| Type | PNG, 8-bit RGBA, see-through background. Her wings are **half see-through** (alpha about 55%) with a solid rim and veins, so the board shows through them. |
| Rows, top to bottom | `idle`, `walk`, `swing`, `shoot-bow`, `shoot-gun`, `cast` |
| Faces | **right** |
| Her size | about **70% of a hero's height** (n): the top of her hair near y 11, her toes near y 40. She **hovers**: her feet never touch the ground line (y 45). The middle of her head is at x 25, y 18. |
| `idle` | hovering in place, bobbing up 0, 1, 2, 1 pixels while her wings flutter (open, half, shut, half). |
| `walk` | she never walks: she flies along, leaning in, legs trailing, two quick wing beats. |
| `swing` | **her punch** (n: "she flies forward quickly and punches"): frame 1 she draws her fist back, frame 2 she **streaks forward** with a pink sparkle trail behind her, frame 3 **the jab** lands with a pink and white burst of light past her fist, frame 4 she drifts back. |
| `shoot-bow`, `shoot-gun` | copies of `swing`: she has no bow or gun, so whichever attack row the game plays for her, it's her punch. |
| `cast` | her Fae talents: hands together, then raised and shining with a few twinkles, wings wide. |
| Note | Her poses are her own, not the heroes': don't follow the template's red and blue hand dots, follow her faint drawing. Her round portrait is still cut from her first `idle` frame (the 30 x 30 square from x 9 to 38 and y 0 to 29), which holds her head and wings. |

Her **dialogue portrait** (`public/art/portraits/vairess.png`, 96 x 144, made by `scripts/portraits/vairess.mjs`)
is, like Noelani's, her first `idle` frame 3 times bigger; she's small, so she fills less of it.
Replace it the same way: `public/art/portraits/custom/vairess.png`, starting from
`public/art/portraits/templates/vairess.png`. Her four talent effects (`fairydust`, `sparkleshield`,
`blink`, `faeTrick`) are in the effects table in 2.4.

#### Penelope (the maid with the huge club): two sheets and her portrait

The third unique hero is **Penelope** (n): spiky red hair, a black and white maid dress with a white
apron and a frilly white headband, white stockings and black shoes, and a **HUGE spiked club about
twice her height**. A hero frame (48 x 48) can't hold a club that big, so, like Noelani, she has a
standing sheet (everywhere outside battle) and a battle sheet (the board and fight cards), and her portrait.

| Thing | Exactly |
| --- | --- |
| The game's files | `public/art/sprites/unique/penelope.png` (standing) and `public/art/sprites/unique/penelope-battle.png` (battle), drawn by `scripts/sprites/unique/penelope.mjs` and `penelope-battle.mjs`, her parts in `scripts/sprites/unique/parts/penelope*.mjs` |
| Drop yours at | `public/art/sprites/custom/unique/penelope.png` and `public/art/sprites/custom/unique/penelope-battle.png` |
| Start from | `public/art/sprites/templates/unique/penelope.png` and `templates/unique/penelope-battle.png` (her current sheets faint underneath) |
| Standing sheet | **192 x 288**, 48 x 48 frames, the 6 hero rows, facing right, her head and feet in the hero spots (her round portrait is cut from her first `idle` frame). `idle` and `walk`: the club on her shoulder, as big as fits the frame (about her own height). `swing`, `shoot-bow`, `shoot-gun`: no room to swing it, so she hefts it on her shoulder (lift, hold, thump back down). `cast`: the club planted behind her in her back hand, her front hand raised. |
| Battle sheet | **704 x 880**: 4 frames across, 5 rows down, each frame **176 x 176**. She stands exactly where a hero stands in a 48 x 48 frame, moved to the bottom middle (her feet on y = 173, the middle of her head at x 88, y 141); the rest of the frame is room for the club (80 pixels long, she's about 43 tall). |
| Battle rows, top to bottom | `idle` (0 to 175): breathing, the club on her shoulder, its spiked head high up behind her. `walk` (176 to 351): the hero steps, club on her shoulder. `smash` (352 to 527): her attack, the windup smash: frame 1 she hauls the club up behind her, frame 2 it's cocked right back over her head (held at the top), frame 3 it whips over (the fast drop), frame 4 it slams down in front of her, front foot stepped in. `bodyguard` (528 to 703): the club planted upright behind her in her back hand, her front arm out, palm open (frames 2 to 4 hold still, so it can loop). `cast` (704 to 879): the club planted behind her, her front hand raised. |
| How the game places it | the 176 x 176 frame is drawn 176 / 48 times bigger than a hero's and stood on the same spot (the bottom middle of her tile), so her pixels are the same size as everyone's and the club spills over the tiles round hers. Keep her in the middle (x 88). |
| Which sheet it is | `src/config/uniqueHeroes.ts` names it: `battleSheet: { id: 'penelope-battle', attackRow: 'smash' }`. |
| Her portrait | `public/art/portraits/penelope.png` (96 x 144, `scripts/portraits/penelope.mjs`): her standing sheet's first `idle` frame 3 times bigger, like Noelani's. Replace it at `public/art/portraits/custom/penelope.png`, from `public/art/portraits/templates/penelope.png`. |

Then `npm run check-sprites` checks them all (name, size, see-through), and you can look at both sheets in
Info > Animations > Unique heroes (the battle sheets are "Noelani in battle" and "Penelope in battle") and the portrait in Info > Previews > Unique heroes (admins only) and her quest's story scenes.

To **add another unique hero's pictures** later: a new file in `scripts/sprites/unique/<id>.mjs`
(copy `noelani.mjs`) and `scripts/portraits/<id>.mjs` (copy that `noelani.mjs`: an `id` and the
`sheet` to make it from), then run `node scripts/draw-sprite-sheets.mjs`. It draws
`sprites/unique/<id>.png`, then makes `portraits/<id>.png` from it, draws both templates, and lists
the new sheet in `layout.json` under `unique`. To give them a battle sheet of their own too (like
Noelani's horse, or Penelope's bigger frames for a weapon that doesn't fit), copy `scripts/sprites/unique/noelani-mounted.mjs`
(or `penelope-battle.mjs`, which draws a hero-sized figure in the bottom middle of a big frame) to `<id>-mounted.mjs` (any id
works; a file that exports its own `frame` size and `rows` is a battle sheet, listed under
`battleSheets`) and name it in their config entry: `battleSheet: { id: '<id>-mounted', attackRow: 'shoot' }`.
The hero's numbers and quests are data too (an entry in `src/config/uniqueHeroes.ts` and a quest
file in `src/uniqueHeroes/quests/data/`): see "Add a whole new unique hero" in `src/uniqueHeroes/quests/README.md`.

---

## 3. Still pictures (no animation)

These are one picture each, no frames. All are **SVG files** drawn by a script, except the quest
event pictures and the story book pictures, which are PNG. "Swap" says how to put yours in:

- **custom/**: drop a PNG in the custom folder; it wins, and no script ever writes there.
- **overwrite PNG**: save your PNG over the file. Its drawing script would draw over it if someone
  ran it again, so keep a copy of yours (outside `public/`) and copy it back if that happens.
- **png-to-svg**: draw a PNG of **exactly the size listed** (see-through, 8-bit RGBA), then run
  `npm run png-to-svg -- <your.png> public/art/<the file>.svg`. It checks the size and writes your
  PNG into that SVG file. The drawing script would draw over it if someone ran it again, so keep your
  PNG (outside `public/`) and run the command again if that happens.

Sizes are in pixels (an SVG's size is its `viewBox`). The game shows each one bigger, keeping its
hard pixel edges.

| Kind | Files | Size | Swap | Drawn by | Faces | See it in the game |
| --- | --- | --- | --- | --- | --- | --- |
| **Ship, side view** (6 kinds: yours `transport`, `escort`, `ship-of-the-line`; the pirates' `skiff`, `skirmisher`, `raider`) | `naval/ships/<kind>-side.svg` | 48 x 72 (the bottom 48 x 48 is the ship's tile, the top 24 rows are masts over the tile above) | png-to-svg | `scripts/naval/draw-ship-kinds.mjs` | **right** (bow on the right; the game mirrors it for left) | sea battles; Info > Battle playground > Naval battle; Info > Encyclopedia > Ships; the port's Shipyard |
| **Ship, sailing up** (its stern, seen from behind) | `naval/ships/<kind>-up.svg` | 48 x 72 | png-to-svg | `scripts/naval/end-views.mjs` | up the screen | a sea battle, when it sails up |
| **Ship, sailing down** (its bow coming at us) | `naval/ships/<kind>-down.svg` | 48 x 72 | png-to-svg | `scripts/naval/end-views.mjs` | down the screen | a sea battle, when it sails down |
| **Sea wall and wall cannon** (port raids) | `naval/beach-wall.svg`, `naval/wall-cannon.svg`, `naval/wall-cannon-down.svg` | 48 x 48 | png-to-svg | `scripts/naval/draw-port-pieces.mjs` | cannon points right | Info > Battle playground > Naval battle > Port raid |
| **Rifle card** (riflemen shooting from deck to deck) | `naval/ship-deck.svg`; `naval/sailor-rifleman.svg`, `-fire.svg`, `-down.svg` | deck 160 x 48; rifleman 24 x 32 | png-to-svg | `scripts/naval/draw-deck.mjs`, `draw-sailors.mjs` | rifleman right | a sea battle, when riflemen fire |
| **Sea shots** | `naval/cannonball.svg`, `naval/splash.svg`, `naval/musket-flash.svg` | 8 x 8, 16 x 16, 12 x 12 | png-to-svg | `scripts/naval/draw-effects.mjs` | - | a sea battle |
| **Quest event pictures** (50) | `events/<name>.png`: `beggar`, `bell`, `bone_fishers`, `bridge`, `candle_circle`, `caravan`, `chapel`, `coin`, `cove`, `crypt`, `deserter`, `ferry`, `fever_camp`, `fog`, `forge`, `frost_altar`, `frozen_lake`, `ghost_ship`, `gravedigger`, `hedge_witch`, `herald`, `hermit`, `knight_grave`, `lightning_ridge`, `mapmaker`, `merchant`, `mine`, `orchard`, `pilgrims`, `pitfighter`, `procession`, `roadside_dice`, `rockslide`, `shipwreck`, `shrine`, `singing_graves`, `sleeping_giant`, `spear_wall`, `storm`, `stranger`, `swollen_ford`, `tavern`, `tournament`, `troll_child`, `troll_toll`, `watchtower`, `web_hollow`, `wild_honey`, `wishing_well`, `wolves` (the names come from `image` in `src/quests/story/data/events.json`) | **384 x 216** PNG (16:9), filling the whole box | overwrite PNG | `scripts/draw-event-art.mjs` | - | a quest or expedition stop on the Quests tab; Info > Encyclopedia > Quest events |
| **Story book pictures** (none yet; optional, one per story page) | `book/<name>.png`, named in the page's `picture` in `src/config/newGameBook.ts` (see [`src/config/newGameBook.README.md`](../../src/config/newGameBook.README.md)) | any PNG (about 160 x 90 looks right); shown up to 35% of the page's height | add your own file | nothing | - | Info > Previews > New game book (admins only) |
| **Screen backgrounds** (14) | `backgrounds/<screen>.svg`: `home`, `map`, `inn`, `quests`, `expeditions`, `mail`, `barracks`, `armory`, `bazaar`, `magic-academy`, `temple`, `info`, `settings`, `admin` | 96 x 54 (yours: any 16:9 PNG, like 96 x 54 or 384 x 216) | **custom/**: `backgrounds/custom/<screen>.png` (see [`backgrounds/README.md`](backgrounds/README.md)) | `scripts/draw-screen-backgrounds.mjs` | - | behind that tab's panel |
| **Village buildings** (11) | `buildings/<id>.svg`: `alchemist`, `apothecary`, `community-center`, `copper-mine`, `farm`, `fletcher`, `garrison`, `hospital`, `mage-outpost`, `stable`, `temple` | 40 x 36 | png-to-svg | `scripts/draw-building-art.mjs` | - | Map > a village's panel |
| **Map pictures** | `map/castle.svg` 64 x 60, `map/port-town.svg` 56 x 46, `map/village.svg` 44 x 34, `map/bandit-camp.svg` 30 x 25, `map/convoy.svg` 40 x 24, `map/padlock.svg` 14 x 16 (over a locked town), `map/road-dirt.svg` 12 x 12 (repeats along roads), `map/shore.svg` 24 x 96 (repeats down the map's left edge) | as listed | png-to-svg | `scripts/draw-map-art.mjs` | - | the Map tab |
| **Supply icons** (7) | `map/<id>.svg`: `arrows`, `copper`, `crystals`, `food`, `gunpowder`, `medicine`, `reverence` | 24 x 24 | png-to-svg | `scripts/draw-map-art.mjs` | - | the Map tab's villages and supplies |
| **Battle grid tiles** (9) | `tiles/<id>.svg`: `grass`, `mountain`, `lake`, `forest`, `ice`, `rampart`, `gate`, `deck`, `mast` | 16 x 16, drawn edge to edge | png-to-svg | `scripts/draw-gear-art.mjs` (letter grids in `scripts/gear-art/tiles.mjs`) | - | every battle board; the fight card's background is the tile it's on |
| **Cart and gate door** | `structures/cart.svg`, `structures/door.svg` | 36 x 36 | png-to-svg | `scripts/draw-fight-art.mjs` | - | convoy ambushes (the cart) and walled gate battles (the doors) |
| **Fight card extras** | `effects/shield-block.svg` (a parry's shield), `effects/aim-tree.svg` (a tree in the aiming game) | 18 x 22, 10 x 34 | png-to-svg | `scripts/draw-card-effects.mjs` | - | a parried arrow; aiming at a target in a forest |
| **Gear pictures** (weapons and armor in the shop) | `gear/<id>.svg` for the 14 weapons and 8 armors (Copper); `gear/tiers/<id>@<tier>.svg` for every other tier (378) | 72 x 84 | png-to-svg | `scripts/draw-weapon-art.mjs`, `scripts/draw-armor-art.mjs` | - | the Armory, the Barracks gear picker, Info > Encyclopedia |
| **Amulets** (19) | `gear/amulet-<tier>.svg`: `copper` and the 18 tiers | 24 x 24 | png-to-svg | `scripts/draw-amulet-art.mjs` | - | the Armory and the Barracks |
| **Spell and miracle icons** (10) | `spells/<id>.svg`: `barrier`, `determination`, `fireball`, `firebolt`, `greater-heal`, `haste`, `heal`, `ice-wall`, `lightning-bolt`, `revive` | 18 x 18 | png-to-svg | `scripts/draw-gear-art.mjs` (letter grids in `scripts/gear-art/spells.mjs`) | - | the Magic Academy, the Temple, the battle popup, Info > Encyclopedia |
| **Item icons** (3) | `items/<id>.svg`: `potion`, `manaPotion`, `holyWater` | 18 x 18 | png-to-svg | `scripts/draw-gear-art.mjs` (`scripts/gear-art/items.mjs`) | - | the Bazaar, the Barracks, over a hero's head when used |
| **Money (gem) icons** (15) | `money/<gem>.svg`: the 15 gem tiers, `onyx` to `redDiamond` (copper, bronze, silver and gold coins are plain coloured dots, not pictures) | 16 x 16 | png-to-svg | `scripts/draw-money-art.mjs` | - | everywhere a price or purse shows |
| **Tab icons** (15) | `tabs/<tab>.svg`: `home`, `map`, `inn`, `quests`, `expeditions`, `mail`, `barracks`, `armory`, `bazaar`, `magic-academy`, `temple`, `info`, `settings`, `admin`, `unit-management` | 18 x 18 | png-to-svg | `scripts/draw-tab-icons.mjs` | - | the tab bar |
| **Old still pictures** (only shown for an enemy with no sprite sheet, and every enemy has one now) | `enemies/<id>.svg` (45, 36 x 36), `enemy-weapons/<id>.svg` (8, 72 x 84); and `bandit-armor/<id>.svg` (6), `troop-outfits/pirate-garb.svg` (72 x 84), which nothing shows at the moment | as listed | png-to-svg | `scripts/draw-enemy-art.mjs`, `draw-weapon-art.mjs`, `draw-armor-art.mjs` | - | nowhere you'd notice: redraw the sprite sheets instead |

---

## 4. Step by step: five examples

How to draw in each app (opening the template, the grid, the pencil, exporting at 100%) is in
[`sprites/README.md`, section 5](sprites/README.md#5-draw-it-in-your-app). These are the whole jobs,
start to finish.

### A hero layer: pink ponytail hair

1. Open `public/art/sprites/templates/hair/ponytail.png` in your pixel art app. It's 192 x 288:
   4 frames across, 6 rows down, with the head marked in every frame and the current ponytail faint
   underneath. Keep `templates/hair-template-guide.png` open beside it.
2. Add a new layer on top. Draw only the hair, in pink, around the head in **every** frame of
   **every** row (24 frames), following the head when it sinks a pixel. Leave the face see-through.
   The hero faces **right**.
3. Hide or delete the template layer. Export a PNG at 100%: it must be **192 x 288**.
4. Save it as `public/art/sprites/custom/hair/ponytail-pink.png` (make the `custom/hair` folder).
5. Run `npm run check-sprites`. It should say `OK     art/sprites/custom/hair/ponytail-pink.png`.
6. Run `npm run dev`, open the page, and look at Info > Hero looks (pick Women): the ponytail row,
   pink column. Info > Animations > Hair plays every row.

Any other hero, troop or bandit layer is the same job with its own template and file name from the
table in 2.1: a body, a hero armor (`custom/hero-armor/plate-armor.png`), a weapon
(`custom/weapons/short-sword.png`), a tier (`custom/weapons/tiers/short-sword@gold.png`).

### A unique hero: Noelani

1. Open `public/art/sprites/templates/unique/noelani.png`. It's 192 x 288, her whole sheet faint
   underneath, the hero marks on top.
2. Draw **all of her** on a new layer, in every frame of every row (24 frames): face, long blue
   hair, red crop top, baggy white pants and **a pistol in each hand**. She faces **right**. Keep
   her head where the faint one is (her round portrait is cut from the first frame). Her
   `shoot-gun` row has both arms out; copy it into `shoot-bow`.
3. Hide the template layer and export a **192 x 288** PNG at 100%.
4. Save it as `public/art/sprites/custom/unique/noelani.png`.
5. For her talking picture: open `public/art/portraits/templates/noelani.png` (96 x 144, her sprite
   made bigger faint underneath), draw her **facing right** on a new layer, hide the template,
   export a **96 x 144** PNG and save it as `public/art/portraits/custom/noelani.png`.
6. For her battle sheet (on her horse): open `public/art/sprites/templates/unique/noelani-mounted.png`
   (256 x 192: 3 rows of 64 x 64 frames, `IDLE`, `WALK`, `SHOOT`), draw her on the horse facing
   **right** with the hooves on the ground line (y = 61 in each frame), hide the template, export a
   **256 x 192** PNG and save it as `public/art/sprites/custom/unique/noelani-mounted.png`.
7. `npm run check-sprites` (each should say `OK`), then `npm run dev`: Info > Animations > Unique
   heroes plays both sheets; her quest's story scenes show the portrait; any battle she's in shows her on the horse.

Vairess is the same as steps 1 to 5 with `vairess` for `noelani` (she has no battle sheet, so no step 6):
a small hovering fairy, about 70% of a hero's height, with long pink hair, half see-through teal wings,
a leaf tunic and shorts and glowing gauntlets, her punch in `swing` (copied into both shooting rows).

Penelope is the same as steps 1 to 6 with `penelope` for `noelani` and `penelope-battle` for
`noelani-mounted`: her battle sheet is **704 x 880** (5 rows of 176 x 176 frames, `IDLE`, `WALK`,
`SMASH`, `BODYGUARD`, `CAST`), her feet on y = 173 in the middle of each frame, the club about twice her height.

### An enemy: the Lich

1. Open `public/art/sprites/templates/enemies/lich.png`. It's 192 x 96: row 1 says `IDLE`, row 2
   `ATTACK`, the Lich faint underneath.
2. Draw the whole Lich on a new layer: 4 frames of standing, then 4 of its attack. It faces
   **left**. Feet on the ground line (y = 45 in each frame), everything inside its 48 x 48 box.
3. Hide the template layer and export a **192 x 96** PNG at 100%.
4. Save it as `public/art/sprites/custom/enemies/lich.png` (underscores in enemy names, like
   `armored_skeleton.png`).
5. `npm run check-sprites`, then `npm run dev` and look at Info > Animations > Enemies, or set up a
   fight against it in Info > Battle playground.

The dragon and the five deck sheets are the same, but **192 x 144** with a 3rd row.

### An effect: the arrow

1. Open `public/art/sprites/templates/effects/arrow.png`. It's **96 x 24**: 4 frames of 24 x 24,
   a dotted cross through the middle of each, the arrow faint underneath.
2. Draw 4 frames of an arrow in flight, pointing **right**, centred on the cross.
3. Export a **96 x 24** PNG and save it as `public/art/sprites/custom/effects/arrow.png`.
4. `npm run check-sprites`, then `npm run dev` and look at Info > Animations > Effects, or shoot a
   bow in Info > Battle playground.

### A ship: the Escort, seen from the side

Ships are SVG pictures with no `custom/` folder, so you draw a PNG and swap it in with
`npm run png-to-svg`.

1. Make a new **48 x 72** picture with a see-through background (or open
   `public/art/naval/ships/escort-side.svg` in a browser and copy it by eye; there's no template).
   The bottom 48 x 48 is the ship's tile: the hull goes there, the waterline about row 63. The top
   24 rows are for masts and sails, which rise over the tile above.
2. Draw it in the 3/4 side view, **facing right** (bow on the right).
3. Export a **48 x 72** PNG at 100%. Save it anywhere outside `public/`, like
   `my-art/escort-side.png`.
4. Run `npm run png-to-svg -- my-art/escort-side.png public/art/naval/ships/escort-side.svg`.
   It says `OK` or what's wrong (the size).
5. `npm run dev`, then Info > Encyclopedia > Ships, or Info > Battle playground > Naval battle.
   Do the same for `escort-up.svg` (sailing away from us, stern first) and `escort-down.svg`
   (coming at us, bow first), both 48 x 72.

[`scripts/naval/README.md`](../../scripts/naval/README.md) describes every naval picture in detail.

---

## 5. Checking your work

`npm run check-sprites` looks at **every PNG** in `public/art/sprites/custom/`,
`public/art/backgrounds/custom/` and `public/art/portraits/custom/` and prints `OK` or `WRONG` and
why, for each one:

| It checks | For |
| --- | --- |
| The name is one the game knows (and lists the right names if not) | every sprite sheet: bodies, hair, armor, hero armor, weapons, tiers, unique heroes, enemies, effects; every background; every dialogue portrait |
| It's really a PNG (not a JPG with `.png` on the end) | all of them |
| The exact size (and says the size it should be, with the rows) | every sprite sheet, effects included; every dialogue portrait (96 x 144) |
| The background can be see-through (saved with transparency) | every sprite sheet and dialogue portrait |
| The shape is 16:9 | every background |

It **can't** see your drawing, so it can't tell if a frame is empty, a pose is off, the picture
faces the wrong way or a background is white but saved with transparency. Look at it in the game.

`npm run png-to-svg` checks the size and the PNG-ness of a picture as it swaps it in (ships,
buildings, icons and the other SVGs). Nothing checks an **event picture** you saved over
`events/`: check it's **384 x 216** in your app, and look at it in Info > Encyclopedia > Quest events.

Where to look, by eye, with `npm run dev`:

| What | Where |
| --- | --- |
| Every sprite sheet playing every row (custom ones included), unique heroes too | Info > Animations |
| Every hero face, hair style and colour | Info > Hero looks |
| Anything in a real battle (pick heroes, troops, enemies, a boss and the map) | Info > Battle playground |
| Ships, the sea wall, sea shots, boarding battles | Info > Battle playground > Naval battle |
| Ship side pictures, quest event pictures, gear, spells | Info > Encyclopedia |
| Buildings, map pictures, supply icons | the Map tab |
| Backgrounds, tab icons, money | every tab |

A new or changed file shows up when the page reloads with `npm run dev` running (restart it if a
brand new `custom/` file doesn't show), and on the live site a few minutes after you push to `main`.

---

## 6. Common mistakes

| What you see | Why | Fix |
| --- | --- | --- |
| `check-sprites`: wrong size, like 384 x 576 or 768 x 1152 | You exported at 2x or 4x. | Export again at 100% / 1x. |
| `check-sprites`: wrong size, like 200 x 250 | The canvas is the wrong size. | Resize the **canvas** (not the picture) to the size in the tables, or start again from the template. |
| `check-sprites`: `is not a PNG file` | It's a JPG (or another kind) renamed to `.png`. | Use your app's Export and pick PNG. |
| `check-sprites`: `has no see-through background` | It was saved as plain RGB, with no transparency. | Erase the background so it shows the checkerboard, and export a PNG with transparency (RGBA). |
| A white or black box around the character | The background isn't see-through, even if the file can be. | Erase the background, then export again. |
| `check-sprites`: `is not the name of a sheet` | A typo, a capital letter, a space, or `-` and `_` mixed up. | Copy the name from the tables. Armor and weapons use `-`, enemies `_`, tiers `@` (`dagger@gold.png`). |
| Your picture doesn't show up at all | The wrong folder (like `custom/plate-armor.png` with no `armor/`), or the site hasn't rebuilt. | Check the "Drop yours at" path. Restart `npm run dev`, or wait for the live site after the push. |
| Grey lines or red, blue and green dots in the game | The template layer was exported too. | Delete the template layer, then export again. |
| Soft, blurry edges, in-between colours | Anti-aliasing or smooth scaling. | Pencil tool, anti-aliasing off, scale only with "nearest neighbour". |
| The hero faces left, or the enemy right | Drawn facing the wrong way. | Flip the whole picture horizontally (Flip Horizontal in the Edit or Image menu). Heroes, unique heroes and their layers face right; every `enemies/` sheet faces left; ship side pictures face right; dialogue portraits face right. |
| A dialogue portrait looks away from the middle on the right side | It was drawn facing left. | Draw it facing right only; the game flips it on the right side. |
| Noelani has no pistols in battle | Her sheets are whole pictures: nothing adds a weapon on top. | Draw her pistols into every frame of `custom/unique/noelani-mounted.png` (her battle sheet) and both pistols into `custom/unique/noelani.png`. |
| Penelope in battle is cut in pieces or tiny | Her battle sheet was saved at the hero size, or at Noelani's. | Save it **704 x 880**: 5 rows of 176 x 176 frames (`idle`, `walk`, `smash`, `bodyguard`, `cast`), her feet on y = 173. |
| Noelani in battle is cut in pieces or the horse is squashed | Her battle sheet was saved at the hero size (192 x 288). | Save it **256 x 192**: 3 rows of 64 x 64 frames (`idle`, `walk`, `shoot`). `npm run check-sprites` says what it should be. |
| The wrong animation plays (walking when it should swing) | Rows in the wrong order. | Hero rows: idle, walk, swing, shoot-bow, shoot-gun, cast. Enemy rows: idle, attack (then breathe or walk). |
| Part of the character is cut off, or shows in the next frame | It crosses its 48 x 48 box. | Keep every frame inside its own box. |
| The character jumps or slides between frames | Frames not lined up with the guide. | Match the head, hands and feet to the template's marks in every frame; feet on y = 45. |
| The armor slides off the body, or the sword floats | The layer isn't in the body's pose. | Draw over the template's pose in every frame, the weapon's grip on the red dot. |
| Your ship, building or event picture went back to the old one | Someone ran its drawing script, which draws over it. | Run `npm run png-to-svg` again with your PNG (or copy your event PNG back). |

---

## 7. Going back to the drawn one

- A `custom/` file: delete it, then commit and push.
  `git rm public/art/sprites/custom/enemies/lich.png`
- A picture you wrote over (an SVG or an event PNG): put back the drawn one with git,
  `git checkout -- public/art/naval/ships/escort-side.svg`, or run its drawing script
  (like `node scripts/naval/draw-naval-art.mjs`), then commit and push.
