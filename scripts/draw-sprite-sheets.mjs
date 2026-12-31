/**
 * Draws the layered sprite sheets ("paper doll" animation) into public/art/sprites/
 * as PNG pictures, plus layout.json, which says how to cut them into frames.
 * Run it with:  node scripts/draw-sprite-sheets.mjs
 * Add --preview to also write an animated GIF to /tmp/sprite-preview/ (or SPRITE_PREVIEW_DIR)
 * (that needs ImageMagick's `convert`).
 *
 * How the layers work:
 * - Every sheet is a grid of frames (see scripts/sprites/frame.mjs for the
 *   size, the rows and the poses). Each row is one animation and each column
 *   one frame of it. Nothing is rotated: each frame is drawn on its own.
 * - body.png is a plain person. Each armor sheet (armor/<id>.png) is drawn
 *   over the body in the same poses, and each weapon sheet (weapons/<id>.png)
 *   in the hand. The game stacks body, armor, weapon, and steps through the
 *   frames of one row. Troops and bandits are drawn this way.
 * - Heroes have their own look (src/config/heroLooks.ts): a bald body per gender
 *   and skin tone (body/<gender>-<skin>.png, see scripts/sprites/body.mjs), a
 *   hair sheet per style and color on top (hair/<style>-<color>.png, see
 *   scripts/sprites/hair.mjs), and armor with no helmet or hood
 *   (hero-armor/<id>.png: every armor file with `forHeroes`, drawn with
 *   `{ headCover: false }`), so a hero's face and hair always show.
 * - Enemy sheets (enemies/<kind>.png) are whole on their own, with two rows:
 *   idle and attack. They're mirrored so enemies face left, toward the heroes.
 *   An enemy with a special move can have more rows after those two (the
 *   dragon's "breathe"): any extra key in its module's `rows`. layout.json
 *   lists them under enemyExtraRows, so the game knows that sheet is taller.
 *
 * - Effect sheets (effects/<id>.png) are the little animations in a fight
 *   card: an arrow flying, a Fireball bursting, a Heal glowing. Each is one
 *   row of frames, and each effect picks its own frame size (16, 24, 32 or 48).
 *
 * - Gear tiers (n's tier art plan, see scripts/tier-art/tierPalette.mjs): every
 *   weapon and every hero armor is drawn once per tier, passing `{ tier }` to its
 *   draw(). Only its metal tips, edges and trim change (scripts/sprites/tierParts.mjs).
 *   Copper is the plain sheet (weapons/<id>.png, hero-armor/<id>.png); each tier
 *   above it goes in a tiers/ folder beside it, named <id>@<tier>
 *   (weapons/tiers/dagger@sapphire.png). A weapon with `tiered = false` (the
 *   Copper-only club) gets no tier sheets. The troops' and bandits' helmeted
 *   armor (armor/<id>.png) is only drawn in Copper. layout.json lists the tiers
 *   and the tiered items (tiers, tieredWeapons, tieredHeroArmor).
 *
 * - Unique heroes (src/config/uniqueHeroes.ts, like Noelani) each have one whole sheet of their own,
 *   unique/<id>.png, drawn by scripts/sprites/unique/<id>.mjs: her body, outfit, hair and weapons all
 *   in one picture, nothing stacked on top, the same size and rows as a hero sheet, facing right.
 *   A module may export `poses` for any row whose poses aren't the heroes' own (Noelani shoots
 *   with both arms out). layout.json lists them under unique.
 * - A unique hero can also have a battle sheet of her own (src/config/uniqueHeroes.ts `battleSheet`),
 *   used only on the battle board and fight cards: Noelani riding a brown horse,
 *   unique/noelani-mounted.png, drawn by scripts/sprites/unique/noelani-mounted.mjs. A unique module
 *   that exports its own `frame` (its frame size, like 64) and `rows` (its own rows, each a list of
 *   poses) is one of these: it's drawn at that size with those rows only, and layout.json lists it
 *   under battleSheets with its frame size and rows (and not under unique).
 *
 * Each armor, weapon, enemy and effect is its own file in scripts/sprites/armor/,
 * weapons/, enemies/ or effects/, which this script finds by itself. To add one, add a
 * file there (copy one that's already there) and run the script again.
 *
 * Custom sheets drawn by hand go in public/art/sprites/custom/ and win over
 * these placeholders (see public/art/sprites/README.md).
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { toPng } from './png.mjs'
import { drawBody, heroBodyDrawer } from './sprites/body.mjs'
import { Canvas, ENEMY_ROWS, FRAME, FRAMES_PER_ROW, POSES, ROWS, joints, weaponRows } from './sprites/frame.mjs'
import { hairDrawer } from './sprites/hair.mjs'
import { HAIR_COLORS, HAIR_STYLES, HERO_GENDERS, SKIN_TONES, hairId, heroBodyId } from './sprites/heroLooks.mjs'
import { writePreview } from './sprites/preview-gif.mjs'
import { TIER_IDS, tierFolder, tieredName } from './tier-art/tierPalette.mjs'
import { PLAIN_TIER } from './sprites/tierParts.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(HERE, '..', 'public', 'art', 'sprites')

// ---------------------------------------------------------------------------
// Finding the layers
// ---------------------------------------------------------------------------

/** Every module in scripts/sprites/<folder>/, sorted by file name. Each exports `id` and `draw`. */
const layersIn = async (folder) => {
  const dir = join(HERE, 'sprites', folder)
  const files = readdirSync(dir).filter((name) => name.endsWith('.mjs')).sort()
  return Promise.all(files.map((name) => import(pathToFileURL(join(dir, name)).href)))
}

// ---------------------------------------------------------------------------
// Making sheets
// ---------------------------------------------------------------------------

/** One frame: a fresh canvas, drawn on, outlined. */
const frame = (draw, pose, row) => {
  const canvas = new Canvas(FRAME, FRAME)
  draw(canvas, pose, row)
  canvas.outline()
  return canvas
}

/**
 * A whole sheet: every row's frames, laid out in a grid. `mirror` flips each frame (for enemies, who face left).
 * Rows not in `drawnRows` are left empty (a sword sheet has no shooting frames), but keep their place in the grid.
 */
const sheet = (rows, posesFor, draw, mirror = false, drawnRows = rows) => {
  const big = new Canvas(FRAME * FRAMES_PER_ROW, FRAME * rows.length)
  rows.forEach((row, r) => {
    if (!drawnRows.includes(row)) return
    posesFor(row).forEach((pose, c) => {
      const one = frame(draw, pose, row)
      for (let y = 0; y < FRAME; y++) {
        for (let x = 0; x < FRAME; x++) {
          const color = one.pixels[y][mirror ? FRAME - 1 - x : x]
          if (color) big.set(c * FRAME + x, r * FRAME + y, color)
        }
      }
    })
  })
  return big
}

/**
 * A unique hero's battle sheet (a module with its own `frame` and `rows`, like Noelani on her horse):
 * each of its rows' poses drawn on a frame of its own size, outlined, laid out in a grid like any sheet.
 */
const battleSheet = (layer) => {
  const size = layer.frame
  const rows = Object.keys(layer.rows)
  const big = new Canvas(size * FRAMES_PER_ROW, size * rows.length)
  rows.forEach((row, r) =>
    layer.rows[row].forEach((pose, c) => {
      const one = new Canvas(size, size)
      layer.draw(one, pose, row)
      one.outline()
      one.pixels.forEach((line, y) => line.forEach((color, x) => color && big.set(c * size + x, r * size + y, color)))
    }),
  )
  return big
}

/** True for a unique module that is a battle sheet: it says its own frame size and rows (see battleSheet). */
const isBattleSheet = (layer) => {
  return Boolean(layer.frame && layer.rows)
}

/**
 * An effect sheet: its frames side by side in one row. Effect modules export
 * `frames`, `size` (each frame is size x size) and draw(canvas, frameIndex);
 * no outline is added, since glows and sparks shouldn't have one (a module
 * outlines itself when it wants one, like the arrow).
 */
const effectSheet = (effect) => {
  const big = new Canvas(effect.size * effect.frames, effect.size)
  for (let f = 0; f < effect.frames; f++) {
    const one = new Canvas(effect.size, effect.size)
    effect.draw(one, f)
    one.pixels.forEach((line, y) => line.forEach((color, x) => color && big.set(f * effect.size + x, y, color)))
  }
  return big
}

/** An enemy sheet's rows: the usual idle and attack, then any extra rows its module draws (like the dragon's "breathe"). */
const enemyRowsOf = (layer) => {
  return [...ENEMY_ROWS, ...extraRowsOf(layer)]
}

/** The rows an enemy module draws beyond idle and attack, in the order it lists them. */
const extraRowsOf = (layer) => {
  return Object.keys(layer.rows).filter((row) => !ENEMY_ROWS.includes(row))
}

/** Each enemy with extra rows, and those rows, like { dragon: ['breathe'] }. Enemies with none are left out. */
const enemyExtraRows = (enemies) => {
  return Object.fromEntries(enemies.filter((layer) => extraRowsOf(layer).length > 0).map((layer) => [layer.id, extraRowsOf(layer)]))
}

// ---------------------------------------------------------------------------
// Hero looks: bodies per gender and skin, hair per style and color, armor with no head cover
// ---------------------------------------------------------------------------

/** Every hero body sheet: { id: 'male-pale', draw }, one per gender and skin tone. */
const heroBodies = () => {
  return HERO_GENDERS.flatMap((gender) => Object.keys(SKIN_TONES).map((skin) => ({ id: heroBodyId(gender, skin), draw: heroBodyDrawer(gender, skin) })))
}

/** Every hair sheet: { id: 'bob-teal', draw }, one per style and color. */
const hairSheets = () => {
  return Object.keys(HAIR_STYLES).flatMap((style) => Object.keys(HAIR_COLORS).map((color) => ({ id: hairId(style, color), draw: hairDrawer(style, color) })))
}

/** The armor a hero can wear (each file with `forHeroes`), drawn with no helmet, hood or face cover. */
const heroArmorOf = (armor) => {
  return armor.filter((layer) => layer.forHeroes).map((layer) => ({ id: layer.id, draw: (c, pose, row) => layer.draw(c, pose, row, { headCover: false }) }))
}

// ---------------------------------------------------------------------------
// Gear tiers: weapons and hero armor drawn once more for every tier above Copper
// ---------------------------------------------------------------------------

/** Every tier above Copper: each gets its own sheets in a tiers/ folder. */
const UPPER_TIERS = TIER_IDS.filter((tier) => tier !== PLAIN_TIER)

/** True for an item drawn in every tier (all but one with `tiered = false`, the Copper-only club). */
const isTiered = (layer) => {
  return layer.tiered !== false
}

/**
 * Every tier sheet to draw for these layers, as { id, tier, draw }: one per tiered layer per tier
 * above Copper. `draw(canvas, pose, row)` draws the layer in that tier; `extra` is any other
 * option the layer's draw needs (the hero armor's headCover: false).
 */
const tierVersions = (layers, extra = {}) => {
  return layers.filter(isTiered).flatMap((layer) =>
    UPPER_TIERS.map((tier) => ({ layer, id: tieredName(layer.id, tier), tier, draw: (c, pose, row) => layer.draw(c, pose, row, { ...extra, tier }) })),
  )
}

/** The weapon sheets in every tier above Copper, as { id ("dagger@sapphire"), tier, canvas }. */
const tieredWeaponSheets = (weapons, heroPoses) => {
  return tierVersions(weapons).map(({ layer, id, tier, draw }) => ({ id, tier, canvas: sheet(ROWS, heroPoses, draw, false, weaponRows(layer.attackRow)) }))
}

/** The hero armor sheets (no head cover) in every tier above Copper, as { id ("plate-armor@sapphire"), tier, canvas }. */
const tieredHeroArmorSheets = (armor, heroPoses) => {
  const forHeroes = armor.filter((layer) => layer.forHeroes)
  return tierVersions(forHeroes, { headCover: false }).map(({ id, tier, draw }) => ({ id, tier, canvas: sheet(ROWS, heroPoses, draw) }))
}

/** What the game needs to know to cut the sheets into frames, and which sheets there are. */
const layout = (armor, weapons, enemies, effects, looks, unique) => {
  return {
    frame: FRAME,
    framesPerRow: FRAMES_PER_ROW,
    heroRows: ROWS,
    enemyRows: ENEMY_ROWS,
    // The few enemy sheets with more rows than idle and attack (each one's extra rows, in order).
    enemyExtraRows: enemyExtraRows(enemies),
    // Where the front and back hands are in each hero frame, so a custom weapon sheet can be drawn to fit.
    hands: Object.fromEntries(ROWS.map((row) => [row, POSES[row].map((pose) => ({ front: pose.front, back: pose.back }))])),
    // Where the middle of the head is in each hero frame, so custom hair can be drawn to follow it.
    heads: Object.fromEntries(ROWS.map((row) => [row, POSES[row].map((pose) => joints(pose).head)])),
    armor: armor.map((layer) => layer.id),
    // The heroes' own sheets: bald bodies (body/<id>.png), hair (hair/<id>.png) and armor with no head cover (hero-armor/<id>.png).
    bodies: looks.bodies.map((sheet) => sheet.id),
    hair: looks.hair.map((sheet) => sheet.id),
    heroArmor: looks.heroArmor.map((sheet) => sheet.id),
    // Each weapon's attack row, and every row its sheet draws (the rest of its sheet is empty).
    weapons: weapons.map((layer) => ({ id: layer.id, row: layer.attackRow ?? 'swing', rows: weaponRows(layer.attackRow) })),
    enemies: enemies.map((layer) => layer.id),
    // Effect sheets are one row each, so each one says its own frame size and count.
    effects: effects.map((effect) => ({ id: effect.id, size: effect.size, frames: effect.frames })),
    // Gear tiers: the tiers above Copper, and the weapons and hero armor drawn in every one of them
    // (weapons/tiers/<id>@<tier>.png and hero-armor/tiers/<id>@<tier>.png; Copper is the plain sheet).
    tiers: UPPER_TIERS,
    tieredWeapons: weapons.filter(isTiered).map((layer) => layer.id),
    tieredHeroArmor: armor.filter((layer) => layer.forHeroes && isTiered(layer)).map((layer) => layer.id),
    // The unique heroes' whole sheets (unique/<id>.png), cut like hero sheets.
    unique: unique.filter((layer) => !isBattleSheet(layer)).map((layer) => layer.id),
    // The unique heroes' battle sheets (unique/<id>.png too), each with its own frame size and rows.
    battleSheets: Object.fromEntries(unique.filter(isBattleSheet).map((layer) => [layer.id, { frame: layer.frame, rows: Object.keys(layer.rows) }])),
  }
}

/** The folder each kind of hero look sheet goes in. */
const HERO_LOOK_FOLDERS = { bodies: 'body', hair: 'hair', heroArmor: 'hero-armor' }

/** Reads every layer module, draws every sheet, writes them all with layout.json, and hands back what it drew. */
const drawEverything = async () => {
  const [armor, weapons, enemies, effects, unique] = await Promise.all(['armor', 'weapons', 'enemies', 'effects', 'unique'].map(layersIn))
  const looks = { bodies: heroBodies(), hair: hairSheets(), heroArmor: heroArmorOf(armor) }
  const sheets = drawSheets(armor, weapons, enemies, effects, looks, unique)
  writeSheets(sheets)
  writeFileSync(join(OUT_DIR, 'layout.json'), JSON.stringify(layout(armor, weapons, enemies, effects, looks, unique), null, 2) + '\n')
  return { sheets, weapons }
}

/** Every sheet as a canvas, by kind: { body, armor: { id: canvas }, ..., tieredWeapons: [{ id, tier, canvas }] }. */
const drawSheets = (armor, weapons, enemies, effects, looks, unique) => {
  const heroPoses = (row) => POSES[row]
  const heroSheets = (list) => Object.fromEntries(list.map(({ id, draw }) => [id, sheet(ROWS, heroPoses, draw)]))
  return {
    body: sheet(ROWS, heroPoses, drawBody),
    armor: Object.fromEntries(armor.map((layer) => [layer.id, sheet(ROWS, heroPoses, layer.draw)])),
    weapons: Object.fromEntries(weapons.map((layer) => [layer.id, sheet(ROWS, heroPoses, layer.draw, false, weaponRows(layer.attackRow))])),
    enemies: Object.fromEntries(enemies.map((layer) => [layer.id, sheet(enemyRowsOf(layer), (row) => layer.rows[row], layer.draw, true)])),
    effects: Object.fromEntries(effects.map((effect) => [effect.id, effectSheet(effect)])),
    bodies: heroSheets(looks.bodies),
    hair: heroSheets(looks.hair),
    heroArmor: heroSheets(looks.heroArmor),
    tieredWeapons: tieredWeaponSheets(weapons, heroPoses),
    tieredHeroArmor: tieredHeroArmorSheets(armor, heroPoses),
    unique: Object.fromEntries(unique.map((layer) => [layer.id, uniqueSheet(layer)])),
  }
}

/** A unique hero's sheet: her battle sheet at its own size, or her whole hero-sized sheet (with any rows of her own poses). */
const uniqueSheet = (layer) => {
  if (isBattleSheet(layer)) return battleSheet(layer)
  return sheet(ROWS, (row) => layer.poses?.[row] ?? POSES[row], layer.draw)
}

/** Writes one sheet as public/art/sprites/<folder>/<id>.png. */
const writeSheet = (folder, id, canvas) => {
  mkdirSync(join(OUT_DIR, folder), { recursive: true })
  writeFileSync(join(OUT_DIR, folder, `${id}.png`), toPng(canvas.pixels))
}

/** Writes every sheet drawSheets made into its folder. */
const writeSheets = (sheets) => {
  writeSheet('.', 'body', sheets.body)
  for (const kind of ['armor', 'weapons', 'enemies', 'effects', 'unique']) for (const [id, canvas] of Object.entries(sheets[kind])) writeSheet(kind, id, canvas)
  // The hero look folders are wiped first, so a removed style or color leaves no old sheet behind.
  for (const [kind, folder] of Object.entries(HERO_LOOK_FOLDERS)) {
    rmSync(join(OUT_DIR, folder), { recursive: true, force: true })
    for (const [id, canvas] of Object.entries(sheets[kind])) writeSheet(folder, id, canvas)
  }
  // The tier sheets, in a tiers/ folder beside each Copper sheet (wiped first too, for the same reason).
  rmSync(join(OUT_DIR, 'weapons', 'tiers'), { recursive: true, force: true })
  for (const { id, tier, canvas } of sheets.tieredWeapons) writeSheet(join('weapons', tierFolder(tier)), id, canvas)
  for (const { id, tier, canvas } of sheets.tieredHeroArmor) writeSheet(join('hero-armor', tierFolder(tier)), id, canvas)
}

const drawn = await drawEverything()
if (process.argv.includes('--preview')) writePreview(drawn)
console.log(
  'Drew the body,',
  Object.keys(drawn.sheets.armor).length,
  'armor,',
  Object.keys(drawn.sheets.weapons).length,
  'weapon,',
  Object.keys(drawn.sheets.enemies).length,
  'enemy and',
  Object.keys(drawn.sheets.effects).length,
  'effect,',
  Object.keys(drawn.sheets.bodies).length,
  'hero body,',
  Object.keys(drawn.sheets.hair).length,
  'hair and',
  Object.keys(drawn.sheets.heroArmor).length,
  'hero armor and',
  Object.keys(drawn.sheets.unique).length,
  'unique hero sprite sheets (battle sheets included), and',
  drawn.sheets.tieredWeapons.length + drawn.sheets.tieredHeroArmor.length,
  'tier sheets (weapons and hero armor above Copper).',
)

// Redraw the templates too, so every new or changed sheet gets a matching template
// (with this new placeholder art faint underneath). See scripts/draw-sprite-templates.mjs.
await import('./draw-sprite-templates.mjs')

// And the big dialogue portraits with their templates (public/art/portraits/). They are made from the
// sheets written above (a unique hero's first idle frame, made bigger), so they must come after them.
await import('./draw-portrait-art.mjs')
