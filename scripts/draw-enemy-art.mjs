/**
 * Draws the enemy pictures (public/art/enemies/<kind>.svg) at 36 x 36 pixels,
 * three times the old 12 x 12 figures, so each kind of enemy looks different.
 * Run it with:  node scripts/draw-enemy-art.mjs
 *
 * It uses the shaded-shape canvas the armor and weapons use (see
 * scripts/pixel-canvas.mjs). Skeletons share one body and add their own
 * hat, hood, armor or keg. Monsters (the hound, trolls, wraith, slime, worm)
 * have bodies of their own. Bandits share one human body (a masked face,
 * a tunic, boots) and add their own hood, hat or armor. Undead knights wear full plate over their
 * bones; the mounted ones ride a skeletal horse or (the troll) an elephant-like beast, drawn small
 * enough that rider and mount fit one tile (the chaos siren rides a black pegasus the same way).
 * Automatons are brass-and-steel robots floating over a rolling iron ball. Weapons are separate pictures drawn beside the
 * enemy on the grid (see scripts/draw-weapon-art.mjs and src/config/enemies.ts).
 *
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, SHADOW, tint } from './pixel-canvas.mjs'
import * as dragonSprite from './sprites/enemies/dragon.mjs'
import * as lichSprite from './sprites/enemies/lich.mjs'
import * as thrallSprite from './sprites/enemies/thrall.mjs'
import { FRAME } from './sprites/frame.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'enemies')
const SIZE = 36

const BONE = material('#ece6d2')
const IRON = material('#8a92a4')
const DARK_IRON = material('#5a6070')
const GOLD = material('#e2b848')
const WOOD = material('#9a6034')
const DARK = { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }
const SHINE = '#ffffff'

/** Two glowing eyes in a dark face or skull, like a little ember in each. */
function glowingEyes(canvas, cx, y, gap, color) {
  for (const side of [-1, 1]) {
    const x = Math.round(cx + side * gap) - (side < 0 ? 1 : 0)
    canvas.rect(x, y, x + 1, y + 1, DARK, { edge: false })
    canvas.dots([[x + (side < 0 ? 1 : 0), y]], color)
  }
}

/** A skull: a round head, a jaw with teeth, dark eye holes with a red glow, and a nose hole. */
function skull(canvas, cx = 18, cy = 9, bone = BONE) {
  canvas.ellipse(cx, cy, 6, 5.5, bone)
  canvas.rect(cx - 3, cy + 4, cx + 2, cy + 6, bone)
  for (let x = cx - 2; x <= cx + 1; x += 2) canvas.dots([[x, cy + 5]], bone.edge)
  glowingEyes(canvas, cx, cy - 1, 2.5, '#f87171')
  canvas.dots([[cx - 0.5 | 0, cy + 2]], SHADOW)
}

/** A skeleton's body: spine, ribs, pelvis, bony arms and legs. */
function skeletonBody(canvas, bone = BONE) {
  canvas.rect(17, 15, 18, 26, material(tint(bone.base, -0.2)), { edge: false })
  for (const y of [17, 19.5, 22]) canvas.line([12.5, y], [23.5, y], 1.6, bone, { edge: false })
  canvas.ellipse(17.5, 26.5, 4.5, 2, bone)
  canvas.line([12.5, 17], [9.5, 25], 2, bone)
  canvas.line([23.5, 17], [26.5, 25], 2, bone)
  canvas.line([15.5, 28], [14, 34], 2, bone)
  canvas.line([19.5, 28], [21, 34], 2, bone)
  canvas.rect(11, 34, 15, 35, bone)
  canvas.rect(20, 34, 24, 35, bone)
}

/** A plain skeleton, then what makes each kind different. */
function skeleton(extras = () => {}, behind = () => {}) {
  return (canvas) => {
    behind(canvas)
    skeletonBody(canvas)
    skull(canvas)
    extras(canvas)
  }
}

/** A green hood with a little cape, for the archer. */
function archerHood(canvas) {
  const hood = material('#3f7a3a')
  canvas.polygon([[11, 10], [13, 3], [18, 1], [23, 3], [25, 10], [23, 8], [18, 5], [13, 8]], hood)
  canvas.polygon([[12, 15], [24, 15], [26, 22], [10, 22]], hood)
  canvas.dots([[14, 4]], tint(hood.base, 0.4))
}

/** A black three-cornered hat with a gold trim, for the rifleman. */
function tricorn(canvas) {
  const felt = material('#2a2a3a')
  canvas.polygon([[8, 6], [18, 1], [28, 6], [24, 7], [18, 5], [12, 7]], felt)
  canvas.rect(13, 3, 23, 5, felt)
  canvas.rect(12, 6, 24, 6, GOLD, { edge: false })
}

/** A dented iron kettle hat with a wide brim, and a leather strap across the ribs, for the mortarman. */
function mortarmanGear(canvas) {
  const strap = material('#7a4a2c')
  canvas.line([12.5, 16], [21, 26], 1.6, strap, { edge: false })
  canvas.dots([[17, 21]], GOLD.base)
  canvas.ellipse(18, 3.5, 5.5, 3.5, IRON)
  canvas.rect(9, 5, 27, 6, IRON)
  canvas.dots([[20, 2], [21, 2]], IRON.shade)
  canvas.dots([[15, 2]], SHINE)
}

/** A leather pad on the troll's shoulder, where its heavy mortar rests. */
function shoulderPad(canvas) {
  canvas.ellipse(7, 15, 4, 3, material('#7a4a2c'))
}

/** An iron helmet and a round wooden shield with an iron boss, for the spearman. */
function spearmanGear(canvas) {
  canvas.ellipse(18, 5, 7, 4, IRON)
  canvas.rect(11, 5, 25, 6, DARK_IRON)
  canvas.dots([[15, 3]], SHINE)
  canvas.ellipse(10, 22, 6, 7, material('#8a5a34'))
  canvas.ellipse(10, 22, 2, 2, IRON)
  canvas.rect(4, 21, 16, 22, GOLD, { edge: false })
}

/** A full iron helmet with a slit, and a breastplate and pauldrons, for the armored skeleton. */
function heavyArmor(canvas) {
  canvas.polygon([[12, 16], [24, 16], [23, 26], [13, 26]], IRON)
  for (const x of [11, 25]) canvas.ellipse(x, 17, 4, 3, DARK_IRON)
  canvas.ellipse(18, 8, 7, 7, IRON)
  canvas.rect(13, 8, 23, 9, DARK, { edge: false })
  canvas.dots([[15, 8], [21, 8]], '#f87171')
  canvas.rect(17, 2, 18, 14, DARK_IRON, { edge: false })
  canvas.dots([[14, 4]], SHINE)
}

/** A long white robe with gold trim and a tall mitre with a cross, for the priest. */
function priestRobes(canvas) {
  const robe = material('#e8ebf3')
  canvas.polygon([[12, 15], [24, 15], [28, 35], [8, 35]], robe)
  canvas.rect(17, 15, 18, 35, GOLD, { edge: false })
  canvas.rect(8, 33, 28, 35, GOLD)
  canvas.polygon([[13, 5], [18, -1], [23, 5]], robe)
  canvas.rect(13, 3, 23, 5, robe)
  canvas.rect(17, 0, 18, 4, GOLD, { edge: false })
  canvas.rect(16, 1, 19, 1, GOLD, { edge: false })
}

/** A powder keg strapped to its back with a lit fuse. */
function kegOnBack(canvas) {
  canvas.ellipse(24, 20, 7, 8, WOOD)
  for (const y of [15, 25]) canvas.rect(17, y, 31, y, DARK_IRON, { edge: false })
  canvas.line([28, 12], [31, 6], 1, material('#e8e0c8'), { edge: false })
  canvas.dots([[31, 5], [32, 4], [30, 4], [31, 3]], '#fde68a')
}

/** A gold crown with red gems and a dark red cape, for the boss. */
function kingly(canvas) {
  canvas.polygon([[11, 4], [13, -1], [15, 2], [18, -2], [21, 2], [23, -1], [25, 4]], GOLD)
  canvas.dots([[18, 1], [13, 2], [23, 2]], '#e11d48')
  canvas.polygon([[12, 15], [24, 15], [27, 34], [9, 34]], material('#6d28d9'))
  canvas.rect(17, 15, 18, 34, GOLD, { edge: false })
}

function bossCape(canvas) {
  canvas.polygon([[10, 14], [26, 14], [32, 35], [4, 35]], material('#9f1239'))
}

/** A skeletal hound, side on and facing left: a long skull, ribs, four bony legs and a tail. */
function boneHound(canvas) {
  canvas.line([13, 18], [29, 18], 2, material(tint(BONE.base, -0.2)), { edge: false })
  for (const x of [16, 19, 22, 25]) canvas.line([x, 16], [x, 23], 1.5, BONE, { edge: false })
  for (const [x, dx] of [[14, -2], [17, 1], [25, -1], [28, 2]]) canvas.line([x, 20], [x + dx, 31], 2, BONE)
  canvas.line([29, 18], [34, 11], 1.5, BONE)
  canvas.ellipse(9, 14, 6, 4.5, BONE)
  canvas.polygon([[2, 15], [6, 13], [6, 19], [3, 19]], BONE)
  for (const x of [3, 5]) canvas.dots([[x, 18]], BONE.edge)
  canvas.polygon([[9, 8], [12, 4], [13, 10]], BONE)
  glowingEyes(canvas, 8.5, 12, 2, '#f87171')
}

/** A big troll: hunched body, small head with tusks and yellow eyes, thick arms and legs. */
function troll(skin, rocky) {
  return (canvas) => {
    for (const x of [12, 24]) canvas.line([x, 26], [x + (x < 18 ? -1 : 1), 34], 6, skin)
    canvas.ellipse(18, 20, 12, 10, skin)
    canvas.line([7, 15], [4, 28], 5.5, skin)
    canvas.line([29, 15], [32, 28], 5.5, skin)
    canvas.ellipse(18, 9, 7, 6, skin)
    canvas.rect(14, 8, 22, 9, material(tint(skin.base, -0.4)), { edge: false })
    canvas.dots([[15, 9], [21, 9]], '#facc15')
    canvas.polygon([[14, 12], [15, 15], [16, 12]], BONE)
    canvas.polygon([[20, 12], [21, 15], [22, 12]], BONE)
    canvas.rect(11, 25, 25, 27, material('#5a3e22'))
    if (rocky) for (const [x, y] of [[12, 18], [22, 16], [17, 22], [26, 23], [9, 21]]) canvas.ellipse(x, y, 1.6, 1.3, material(tint(skin.base, -0.25)), { edge: false })
    else for (const [x, y] of [[13, 18], [23, 21]]) canvas.dots([[x, y], [x + 1, y]], tint(skin.base, -0.3))
  }
}

/** A robed caster with a deep hood or a pointed hat, a dark face and glowing eyes (no face shows). */
function caster(robeColor, eyeColor, hat) {
  return (canvas) => {
    const robe = material(robeColor)
    canvas.polygon([[12, 14], [24, 14], [29, 35], [7, 35]], robe)
    for (const x of [13, 23]) canvas.line([x, 22], [x + (x < 18 ? -1 : 1), 34], 1, { ...robe, base: robe.shade, light: robe.shade }, { edge: false })
    canvas.line([12, 16], [8, 25], 3.5, robe)
    canvas.line([24, 16], [28, 25], 3.5, robe)
    if (hat === 'pointed') {
      canvas.ellipse(18, 10, 6, 5, robe)
      canvas.polygon([[9, 7], [27, 7], [21, 4], [20, -1], [14, 4]], robe)
      canvas.rect(9, 6, 27, 7, material(tint(robeColor, 0.4)))
    } else {
      canvas.ellipse(18, 9, 7, 7, robe)
    }
    canvas.ellipse(18, 11, 4, 3.5, DARK, { edge: false })
    glowingEyes(canvas, 18, 10, 2, eyeColor)
  }
}

/** Snowflakes around the ice wizard. */
function frost(canvas) {
  for (const [x, y] of [[4, 6], [32, 10], [6, 28]]) canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#e0f2fe')
}

/** A little skull pendant on the necromancer's chest. */
function skullPendant(canvas) {
  canvas.ellipse(18, 19, 2.5, 2, BONE)
  canvas.dots([[17, 19], [19, 19]], SHADOW)
}

/** A wraith: a pale, see-through-looking ghost with a ragged trailing hem, hollow eyes and wispy arms. */
function wraith(canvas) {
  const mist = material('#a5b4fc')
  const pale = material('#c7d2fe')
  const hem = []
  for (let i = 0; i <= 8; i++) hem.push([28 - i * 2.5, 30 + (i % 2 === 0 ? 5 : 0)])
  canvas.polygon([[11, 10], [25, 10], [28, 30], ...hem, [8, 30]], mist)
  canvas.line([11, 16], [3, 24], 3, pale)
  canvas.line([25, 16], [33, 24], 3, pale)
  canvas.ellipse(18, 10, 8, 8, pale)
  canvas.ellipse(15, 10, 2, 2.5, DARK, { edge: false })
  canvas.ellipse(21, 10, 2, 2.5, DARK, { edge: false })
  canvas.ellipse(18, 15, 1.5, 1.5, DARK, { edge: false })
  // A soft glow streak, so it looks like it's made of light.
  for (const [x, y] of [[13, 5], [12, 6], [10, 20], [10, 21]]) canvas.dots([[x, y]], '#eef2ff')
}

/** A bog slime: a green blob with a shine, two eyes and drips. */
function bogSlime(canvas) {
  const slime = material('#65a30d')
  canvas.polygon([[3, 34], [5, 22], [10, 14], [18, 11], [26, 14], [31, 22], [33, 34]], slime)
  canvas.ellipse(18, 23, 14, 11, slime)
  canvas.ellipse(13, 21, 3, 3.5, material('#f7fee7'))
  canvas.ellipse(23, 21, 3, 3.5, material('#f7fee7'))
  canvas.dots([[13, 22], [23, 22], [14, 22], [24, 22]], SHADOW)
  canvas.ellipse(11, 15, 3, 1.5, material('#bef264'), { edge: false })
  for (const x of [8, 27]) canvas.ellipse(x, 34, 1.5, 1.5, slime)
  canvas.rect(14, 28, 22, 29, material('#365314'), { edge: false })
}

/** A grave worm rearing out of a dirt mound, segment by segment, with a round mouth full of teeth. */
function graveWorm(canvas) {
  const skin = material('#b45309')
  canvas.ellipse(18, 33, 15, 4, material('#5a3e22'))
  const segments = [[22, 28], [24, 23], [23, 18], [20, 13], [15, 10]]
  segments.forEach(([x, y], i) => canvas.ellipse(x, y, 5 - i * 0.2, 4.5, skin))
  for (const [x, y] of segments.slice(0, 4)) canvas.rect(x - 4, y + 2, x + 3, y + 2, skin.edge, { edge: false })
  canvas.ellipse(11, 9, 4, 4, material('#7c2d12'))
  canvas.ellipse(10, 9, 2.5, 2.5, DARK, { edge: false })
  for (const [x, y] of [[9, 7], [12, 8], [9, 11], [11, 11]]) canvas.dots([[x, y]], '#f4f1e6')
  canvas.dots([[17, 7]], tint(skin.base, 0.5))
}

const SKIN = material('#d9a47a')
const LEATHER = material('#7a4a2c')

/** A bandit's body: a head with a dark cloth mask over the mouth, a tunic with a belt, legs and boots. */
function banditBody(canvas, tunicColor) {
  const tunic = material(tunicColor)
  for (const x of [15, 21]) canvas.line([x, 27], [x + (x < 18 ? -1 : 1), 33], 3, material('#3b3328'))
  canvas.rect(11, 33, 16, 35, LEATHER)
  canvas.rect(20, 33, 25, 35, LEATHER)
  canvas.polygon([[12, 15], [24, 15], [26, 28], [10, 28]], tunic)
  canvas.rect(11, 23, 25, 24, LEATHER, { edge: false })
  canvas.dots([[18, 23]], GOLD.base)
  canvas.line([12, 16], [8, 25], 3, tunic)
  canvas.line([24, 16], [28, 25], 3, tunic)
  for (const x of [8, 28]) canvas.ellipse(x, 26, 1.5, 1.5, SKIN, { edge: false })
  canvas.ellipse(18, 9, 5.5, 6, SKIN)
  // The mask: a dark cloth over the nose and mouth, so only the eyes show.
  canvas.rect(12, 10, 24, 14, material('#2b2b3b'))
  canvas.dots([[16, 8], [20, 8]], SHADOW)
}

/** A plain bandit with a brown hood, then what makes each kind different. */
function bandit(tunicColor, headgear) {
  return (canvas) => {
    banditBody(canvas, tunicColor)
    headgear(canvas)
  }
}

/** A hood pulled up over the head. */
function banditHood(color) {
  return (canvas) => {
    const hood = material(color)
    canvas.polygon([[12, 9], [13, 3], [18, 1], [23, 3], [24, 9], [22, 6], [18, 4], [14, 6]], hood)
    canvas.dots([[15, 3]], tint(hood.base, 0.4))
  }
}

/** A floppy wide-brimmed hat, for the musketeer. */
function slouchHat(canvas) {
  const felt = material('#4a3b2a')
  canvas.ellipse(18, 4, 5, 3, felt)
  canvas.rect(9, 5, 27, 6, felt)
  canvas.rect(13, 4, 23, 4, material('#a83232'), { edge: false })
}

/** An iron cap and a chain mail shirt over the tunic, for the brute. */
function bruteMail(canvas) {
  canvas.polygon([[12, 15], [24, 15], [25, 23], [11, 23]], IRON)
  for (let y = 17; y <= 21; y += 2) for (let x = 13; x <= 23; x += 2) canvas.dots([[x, y]], DARK_IRON.base)
  canvas.ellipse(18, 4.5, 6, 3.5, DARK_IRON)
  canvas.dots([[15, 3]], SHINE)
}

// ---------------------------------------------------------------------------
// Undead knights, mounts and the giant spider
// ---------------------------------------------------------------------------

const PLATE = material('#5c6273')
const DARK_PLATE = material('#3e4250')
const CAPE = material('#7f1d1d')
const SLIT = material('#15121e')
const KNIGHT_GLOW = '#f87171'

/**
 * A flat-topped bucket helm facing left: a glowing eye slit across it, a dark
 * bar down the face (the T), a gold rim and a red crest. `half` and `tall`
 * are how far it reaches from its middle, across and up/down.
 */
function bucketHelm(canvas, x, y, half, tall) {
  canvas.polygon([[x - half, y - tall + 2], [x - half + 2, y - tall], [x + half - 2, y - tall], [x + half, y - tall + 2], [x + half, y + tall], [x - half, y + tall]], PLATE)
  canvas.rect(x - half, y - 1, x + 1, y, SLIT, { edge: false })
  canvas.rect(x - 3, y - 1, x - 2, y + tall - 2, SLIT, { edge: false })
  canvas.dots([[x - half + 1, y - 1], [x - 1, y - 1]], KNIGHT_GLOW)
  canvas.dots([[x - half + 1, y], [x - 1, y]], '#fecaca')
  canvas.rect(x - half, y + tall, x + half, y + tall, GOLD, { edge: false })
  canvas.rect(x - 1, y - tall - 2, x + 1, y - tall - 1, CAPE, { edge: false })
  canvas.dots([[x + half - 2, y - tall + 2]], SHINE)
}

/** A torn cape hanging behind, from the shoulders down to a ragged hem at `hemY`, flaring out to the right. */
function tornCape(canvas, x0, x1, top, hemY, flare) {
  const hem = []
  for (let i = 0; i <= 6; i++) hem.push([x1 + flare - (i * (x1 - x0 + flare + 2)) / 6, hemY - (i % 2 === 0 ? 0 : 3)])
  canvas.polygon([[x0, top], [x1, top], ...hem], CAPE)
}

/** A kite shield, point down, with a gold rim and a pale skull on its dark face. */
function kiteShield(canvas, x, y, w, h) {
  canvas.polygon([[x - w, y - h], [x + w, y - h], [x + w, y + h * 0.2], [x, y + h], [x - w, y + h * 0.2]], GOLD)
  canvas.polygon([[x - w + 1, y - h + 1], [x + w - 1, y - h + 1], [x + w - 1, y + h * 0.2], [x, y + h - 1.5], [x - w + 1, y + h * 0.2]], material('#2f3340'), { edge: false })
  canvas.ellipse(x, y - 2, 2, 1.8, BONE, { edge: false })
  canvas.dots([[x - 1, y - 2], [x + 1, y - 2]], SHADOW)
}

/**
 * The undead knight: a big skeleton in blackened full plate. Bare bones show
 * at the neck, waist, thighs and forearms. A torn red cape hangs behind and a
 * kite shield is held up in front.
 */
function undeadKnight(canvas) {
  tornCape(canvas, 11, 25, 13, 35, 6)
  for (const [hip, knee, foot] of [[[15, 25], [14, 29], [12, 33]], [[21, 25], [22, 29], [23, 33]]]) {
    canvas.line(hip, knee, 2, BONE)
    canvas.line(knee, foot, 4, PLATE)
    canvas.ellipse(knee[0], knee[1], 2, 1.6, PLATE)
    canvas.rect(foot[0] - 3, 33, foot[0] + 2, 35, DARK_PLATE)
  }
  canvas.rect(17, 22, 18, 26, BONE)
  canvas.ellipse(17.5, 25.5, 4.5, 1.6, BONE)
  for (const x of [10, 21]) canvas.rect(x, 25, x + 4, 27, DARK_PLATE)
  for (const x of [8, 28]) canvas.line([x, 16], [x + (x < 18 ? -2 : 2), 24], 2, BONE)
  canvas.polygon([[10, 13], [26, 13], [25, 22], [11, 22]], PLATE)
  canvas.rect(10, 13, 25, 13, GOLD, { edge: false })
  canvas.rect(17, 14, 18, 21, DARK_PLATE, { edge: false })
  canvas.dots([[23, 15]], SHINE)
  for (const x of [9, 27]) {
    canvas.ellipse(x, 14, 4, 3, DARK_PLATE)
    canvas.rect(x - 3, 16, x + 3, 16, GOLD, { edge: false })
  }
  canvas.rect(17, 11, 19, 12, BONE)
  bucketHelm(canvas, 18, 6, 6, 5)
  kiteShield(canvas, 6, 22, 4.5, 7)
}

/**
 * A skeletal horse side on, facing left, filling the picture's width: a long
 * skull with a red-glowing eye, a neck with a ghostly grey mane, ribs under the
 * spine, four bony legs with dark hooves and a wispy tail. `barding` adds a
 * ragged cloth over its body and an iron plate down its face.
 */
function skeletalHorse(canvas, barding) {
  const hip = [28, 20]
  const withers = [14, 19]
  const poll = [9, 9]
  const wisp = material('#6b7280')
  const farBone = material('#b8b09a')
  for (const [from, to] of [[hip, [31, 35]], [[withers[0] + 1, 22], [17, 35]]]) canvas.line(from, to, 2, farBone, { edge: false })
  canvas.line(hip, [34, 27], 2, wisp, { edge: false })
  canvas.line(hip, withers, 2.5, material(tint(BONE.base, -0.2)), { edge: false })
  for (let i = 0; i < 4; i++) canvas.line([16 + i * 3, 20], [16 + i * 3, 26 - Math.abs(i - 1.5)], 1.5, BONE, { edge: false })
  canvas.ellipse(hip[0], hip[1] + 1, 3, 2.5, BONE)
  if (barding) {
    canvas.polygon([[31, 18], [12, 17], [12, 28], [15, 27], [18, 29], [21, 27], [24, 29], [27, 27], [30, 29]], barding)
    canvas.rect(12, 17, 31, 17, GOLD, { edge: false })
  }
  canvas.line([hip[0] - 1, 22], [hip[0] - 3, 28], 2.5, BONE, { edge: false })
  canvas.line([hip[0] - 3, 28], [27, 35], 2, BONE, { edge: false })
  canvas.line([withers[0], 22], [13, 35], 2, BONE, { edge: false })
  for (const x of [12, 16, 26, 30]) canvas.rect(x, 34, x + 2, 35, material('#4a4440'))
  canvas.line(withers, poll, 3, material(tint(BONE.base, -0.2)), { edge: false })
  for (let i = 0; i < 3; i++) canvas.line([withers[0] - 1 - i * 2, withers[1] - 3 - i * 3], [withers[0] + 3 - i * 2, withers[1] - 2 - i * 3], 1.4, wisp, { edge: false })
  canvas.polygon([[poll[0] + 2, poll[1] - 1], [poll[0] - 2, poll[1] - 3], [poll[0] - 8, poll[1] + 5], [poll[0] - 8, poll[1] + 8], [poll[0] - 5, poll[1] + 8], [poll[0], poll[1] + 4]], BONE)
  canvas.ellipse(poll[0] - 0.5, poll[1], 3, 2.5, BONE)
  canvas.polygon([[poll[0], poll[1] - 2], [poll[0] + 1, poll[1] - 6], [poll[0] + 2, poll[1] - 1]], BONE)
  if (barding) canvas.polygon([[poll[0] - 1, poll[1] - 3], [poll[0] - 4, poll[1] - 3], [poll[0] - 8, poll[1] + 4], [poll[0] - 6, poll[1] + 6]], DARK_PLATE)
  canvas.rect(poll[0] - 2, poll[1] - 1, poll[0] - 1, poll[1], DARK, { edge: false })
  canvas.dots([[poll[0] - 2, poll[1] - 1]], '#f87171')
  canvas.dots([[poll[0] - 6, poll[1] + 8], [poll[0] - 4, poll[1] + 8]], '#f4f1e6')
}

/** The undead knight on its barded warhorse: a plated leg down the horse's side, the breastplate, a shoulder plate, the helm and its torn cape. */
function mountedUndeadKnight(canvas) {
  tornCape(canvas, 19, 25, 9, 21, 5)
  skeletalHorse(canvas, CAPE)
  canvas.line([21, 19], [17, 22], 3, PLATE)
  canvas.line([17, 22], [18, 27], 2.5, DARK_PLATE)
  canvas.rect(15, 26, 19, 27, DARK_PLATE)
  canvas.polygon([[18, 9], [26, 9], [25, 19], [19, 19]], PLATE)
  canvas.rect(18, 9, 25, 9, GOLD, { edge: false })
  canvas.line([19, 11], [15, 16], 2, BONE)
  canvas.ellipse(19, 10, 3, 2.2, DARK_PLATE)
  bucketHelm(canvas, 22, 5, 4, 4)
}

/** A plain skeleton on a bare skeletal horse: a small skull, ribs on the saddle, a bony leg and arm. */
function mountedSkeleton(canvas) {
  skeletalHorse(canvas, null)
  canvas.line([23, 8], [26, 15], 1.6, material('#b8b09a'), { edge: false })
  canvas.rect(21, 8, 22, 19, material(tint(BONE.base, -0.2)), { edge: false })
  for (const y of [10, 12.5, 15]) canvas.line([18.5, y], [25.5, y], 1.4, BONE, { edge: false })
  canvas.ellipse(21.5, 18.5, 3.5, 1.5, BONE)
  canvas.line([20, 19], [16, 22], 2, BONE)
  canvas.line([16, 22], [17, 27], 1.8, BONE)
  canvas.line([19, 10], [15, 16], 1.8, BONE)
  canvas.ellipse(21, 4, 4, 3.8, BONE)
  canvas.rect(19, 7, 23, 7, BONE.edge, { edge: false })
  glowingEyes(canvas, 20.5, 3, 1.5, '#f87171')
}

/**
 * A troll riding a big grey elephant-like beast, facing left: the beast's
 * pillar legs, round body, big head with a floppy ear, tusks and a long
 * curling trunk; a red blanket and a wooden howdah on its back; and the green
 * troll (club troll colours) sitting in the howdah.
 */
function mountedTroll(canvas) {
  const hide = material('#8a7f78')
  const farHide = material(tint('#8a7f78', -0.2))
  const trollSkin = material('#6b8f4e')
  for (const x of [11, 29]) canvas.rect(x - 2, 24, x + 2, 35, farHide)
  canvas.ellipse(19, 22, 13, 7.5, hide)
  for (const x of [8, 25]) canvas.rect(x - 2, 25, x + 2, 35, hide)
  for (const x of [6, 8, 10, 23, 25, 27]) canvas.dots([[x, 35]], '#d6cfc4')
  canvas.line([3, 21], [2, 27], 3, hide, { edge: false })
  canvas.line([2, 27], [3, 31], 2.2, hide, { edge: false })
  canvas.line([3, 31], [5, 32], 1.8, hide, { edge: false })
  canvas.ellipse(6, 18, 5.5, 5.5, hide)
  canvas.line([5, 22], [2, 25], 1.8, BONE)
  canvas.line([2, 25], [1, 22], 1.4, BONE)
  canvas.ellipse(10, 19, 3, 4.5, material(tint('#8a7f78', -0.12)))
  canvas.rect(4, 16, 5, 16, SHADOW, { edge: false })
  canvas.polygon([[7, 14], [30, 14], [30, 21], [26, 19], [22, 21], [18, 19], [14, 21], [10, 19], [8, 21]], material('#9f1239'))
  canvas.rect(7, 14, 30, 14, GOLD, { edge: false })
  canvas.ellipse(19, 9, 5.5, 4, trollSkin)
  canvas.line([23, 8], [25, 12], 3, material(tint('#6b8f4e', -0.18)))
  canvas.rect(9, 10, 28, 13, WOOD)
  canvas.rect(9, 10, 28, 10, material('#4d301a'), { edge: false })
  for (const x of [9, 28]) canvas.rect(x, 5, x, 9, material('#4d301a'), { edge: false })
  canvas.line([14, 8], [11, 10], 3, trollSkin)
  canvas.ellipse(16, 4, 4, 3.5, trollSkin)
  canvas.rect(13, 3, 18, 3, material(tint('#6b8f4e', -0.4)), { edge: false })
  canvas.dots([[14, 4], [17, 4]], '#facc15')
  canvas.dots([[14, 6], [17, 6]], BONE.base)
}

/**
 * A giant spider side on, facing left: eight jointed legs arching up around
 * its body (the far ones darker), a big hairy back half with an orange mark,
 * a cluster of glowing red eyes and two fangs dripping green poison.
 */
function giantSpider(canvas) {
  const body = material('#6b5545')
  const nearLeg = material('#5e4a3c')
  const farLeg = material('#3f332b')
  const hair = tint('#6b5545', 0.35)
  const hips = [[13, 25], [15, 26], [17, 26], [19, 25]]
  const knees = [[5, 16], [9, 13], [24, 12], [30, 14]]
  const feet = [[1, 35], [6, 35], [25, 35], [33, 35]]
  const leg = (hip, knee, foot, mat) => {
    canvas.line(hip, knee, 2, mat)
    canvas.line(knee, foot, 1.4, mat)
    canvas.dots([[knee[0], knee[1] - 1]], hair)
  }
  hips.forEach((hip, i) => leg([hip[0] + 1, hip[1] - 1], [knees[i][0] + (i < 2 ? 3 : -3), knees[i][1] + 2], [feet[i][0] + (i < 2 ? 3 : -3), 34], farLeg))
  hips.forEach((hip, i) => leg(hip, knees[i], feet[i], nearLeg))
  canvas.ellipse(25, 21, 9, 7, body)
  for (const [x, y] of [[18, 16], [22, 14], [27, 14], [31, 16], [33, 20]]) canvas.dots([[x, y], [x + 1, y]], hair)
  canvas.polygon([[20, 18], [25, 16], [30, 18], [25, 19]], material('#c2410c'), { edge: false })
  canvas.polygon([[22, 22], [25, 20], [28, 22], [25, 23]], material('#c2410c'), { edge: false })
  canvas.ellipse(11, 24, 6, 4.5, body)
  canvas.rect(6, 20, 10, 23, material('#2a211c'), { edge: false })
  for (const [x, y, big] of [[8, 21, true], [6, 22, true], [9, 20, false], [5, 20, false], [7, 20, false], [10, 22, false]]) canvas.dots([[x, y]], big ? '#fecaca' : '#f87171')
  for (const [x0, x1] of [[6, 5], [9, 9]]) {
    canvas.line([x0, 27], [x1, 31], 1.6, material('#7f1d1d'))
    canvas.dots([[x1, 32]], '#84cc16')
  }
  canvas.dots([[5, 34]], '#84cc16')
}

// ---------------------------------------------------------------------------
// Automatons (Dr Warmachine's robots)
// ---------------------------------------------------------------------------

const BRASS = material('#c9963a')
const STEEL = material('#9aa3b5')
const ROBOT_IRON = material('#4a505e')
const ROBOT_GLOW = '#67e8f9'
const FAINT_GLOW = '#2b8a8f'

/**
 * The iron ball an automaton floats on instead of legs: a dark ball with a
 * brass band round its middle, two rivets on the band, and a shine on top.
 */
function automatonBall(canvas) {
  canvas.ellipse(18, 30, 5.5, 5.5, ROBOT_IRON)
  canvas.rect(13, 30, 23, 30, BRASS, { edge: false })
  canvas.dots([[15, 30], [20, 30]], BRASS.edge)
  canvas.dots([[16, 26], [15, 27]], STEEL.light)
}

/** The faint glow in the gap between the floating body and its ball (whatever keeps it up). */
function automatonGlow(canvas) {
  canvas.dots([[15, 23], [16, 23], [17, 24], [18, 24], [19, 24], [20, 23], [21, 23]], FAINT_GLOW)
  canvas.dots([[17, 23], [18, 23], [19, 23]], ROBOT_GLOW)
}

/** A barrel-shaped brass body with rivets down its sides and a little steel gear on the chest. */
function automatonBody(canvas) {
  canvas.ellipse(18, 19, 7, 3.5, BRASS)
  canvas.rect(11, 13, 25, 19, BRASS)
  canvas.rect(12, 12, 24, 13, STEEL)
  for (const y of [14, 17]) canvas.dots([[12, y], [24, y]], BRASS.edge)
  canvas.ellipse(18, 16.5, 2.5, 2.5, STEEL)
  canvas.dots([[18, 13], [18, 20], [15, 16], [21, 16]], STEEL.shade)
  canvas.dots([[18, 16]], ROBOT_IRON.base)
}

/** Steel arms in two jointed pieces, hanging at its sides with brass clamp hands. */
function automatonArms(canvas) {
  for (const side of [-1, 1]) {
    const shoulder = [18 + side * 7.5, 14]
    const elbow = [18 + side * 9, 18]
    const hand = [18 + side * 9, 22]
    canvas.line(shoulder, elbow, 2, STEEL)
    canvas.line(elbow, hand, 2, STEEL)
    canvas.ellipse(...shoulder, 2, 2, BRASS)
    canvas.ellipse(...hand, 1.5, 1.5, BRASS)
  }
}

/** A domed steel head on a brass collar, with a glowing slit for an eye. */
function automatonHead(canvas) {
  canvas.rect(15, 10, 21, 11, BRASS)
  canvas.ellipse(18, 6.5, 5.5, 5, STEEL)
  canvas.rect(13, 6, 23, 8, STEEL)
  canvas.rect(14, 6, 22, 7, DARK, { edge: false })
  canvas.dots([[16, 6], [17, 6], [18, 6], [19, 6], [20, 6]], ROBOT_GLOW)
  canvas.dots([[15, 3], [16, 2]], SHINE)
  canvas.dots([[14, 9], [22, 9]], STEEL.edge)
}

/** A whole automaton, then what makes each kind different (drawn behind it or on top). */
function automaton(extras = () => {}, behind = () => {}) {
  return (canvas) => {
    behind(canvas)
    automatonBall(canvas)
    automatonGlow(canvas)
    automatonBody(canvas)
    automatonArms(canvas)
    automatonHead(canvas)
    extras(canvas)
  }
}

// --- Golems (golem, golem_guardian, golem_gunner) ---
// Chunky grey-brown rock golems: a blocky boulder body on short thick legs, huge
// stone fists, a small head sunk between the shoulders, mossy patches, and orange
// cracks and eyes glowing from inside. Their weapons are drawn beside them on the grid.

const ROCK = material('#8f8574')
const DARK_ROCK = material('#62584b')
const GOLEM_MOSS = material('#5f8a3a')
const GOLEM_GLOW = '#fbbf24'

/** Short glowing cracks in the rock: each is a list of pixels lit orange. */
function golemCracks(canvas, cracks) {
  for (const crack of cracks) canvas.dots(crack, GOLEM_GLOW)
}

/** The rock body every golem shares: legs, a big chest, shoulder boulders, arms and fists. */
function golemBody(canvas) {
  for (const x of [10, 21]) canvas.rect(x, 28, x + 5, 35, DARK_ROCK)
  canvas.polygon([[8, 14], [28, 14], [30, 22], [26, 30], [10, 30], [6, 22]], ROCK)
  canvas.polygon([[18, 22], [30, 22], [26, 30], [18, 30]], DARK_ROCK, { edge: false })
  for (const x of [6, 30]) canvas.ellipse(x, 15, 4.5, 4, ROCK)
  for (const x of [4, 32]) {
    canvas.rect(x - 2, 17, x + 2, 24, DARK_ROCK)
    canvas.ellipse(x, 27, 3.5, 3.5, ROCK)
  }
  canvas.ellipse(11, 16, 3, 1.5, GOLEM_MOSS, { edge: false })
  canvas.ellipse(29, 12, 2.5, 1.5, GOLEM_MOSS, { edge: false })
  canvas.dots([[12, 33], [13, 33]], GOLEM_MOSS.base)
  golemCracks(canvas, [[[15, 18], [16, 19], [16, 20], [17, 21]], [[22, 24], [23, 25], [22, 26]], [[31, 21], [32, 22]]])
}

/** A small square head sunk between the shoulders, with a heavy brow and two glowing eyes. */
function golemHead(canvas) {
  canvas.rect(13, 5, 23, 13, ROCK)
  canvas.rect(13, 5, 23, 6, DARK_ROCK, { edge: false })
  glowingEyes(canvas, 18, 8, 2.5, GOLEM_GLOW)
  canvas.dots([[17, 11], [18, 11], [19, 11]], DARK_ROCK.shade)
  canvas.dots([[14, 4], [15, 4], [16, 4]], GOLEM_MOSS.base)
}

/** A plain golem, then what makes each kind different. */
function golem(extras = () => {}) {
  return (canvas) => {
    golemBody(canvas)
    golemHead(canvas)
    extras(canvas)
  }
}

/** A steel fin along the top of the head, for the sword automaton. */
function automatonCrest(canvas) {
  canvas.polygon([[15, 2], [17, -1], [22, -1], [21, 2]], BRASS)
  canvas.dots([[18, 0]], BRASS.light)
}

/** A brass quiver of arrows on its back, for the archer. */
function automatonQuiver(canvas) {
  canvas.line([29, 5], [25, 16], 3.5, material('#8a5a34'))
  canvas.rect(27, 5, 30, 5, BRASS, { edge: false })
  for (const [x, y] of [[28, 2], [30, 3]]) canvas.dots([[x, y], [x, y + 1], [x, y + 2]], '#e8e0c8')
}

/** A thin antenna with a glowing bulb (it sights its musket by it), for the rifleman. */
function automatonAntenna(canvas) {
  canvas.line([21, 3], [24, -1], 1, STEEL, { edge: false })
  canvas.dots([[24, 0], [25, 0]], '#f87171')
}

/** A little smokestack on its back puffing grey smoke, and a leather strap across its body, for the mortarman. */
function automatonSmokestack(canvas) {
  canvas.rect(24, 3, 26, 11, ROBOT_IRON)
  canvas.rect(23, 3, 27, 3, BRASS, { edge: false })
  canvas.ellipse(28, 1, 2, 1.5, material('#9ca3af'), { edge: false })
}

function automatonStrap(canvas) {
  canvas.line([12, 13], [22, 21], 1.6, material('#7a4a2c'), { edge: false })
  canvas.dots([[17, 17]], GOLD.base)
}

/** A stone slab strapped over the guardian's chest and a squared stone helm. */
function golemGuardianGear(canvas) {
  canvas.polygon([[10, 16], [26, 16], [25, 27], [11, 27]], DARK_ROCK)
  for (const [a, b] of [[[18, 18], [18, 25]], [[15, 21], [21, 21]]]) canvas.line(a, b, 1, material(GOLEM_GLOW), { edge: false })
  canvas.rect(12, 3, 24, 6, DARK_ROCK)
  canvas.dots([[14, 2], [15, 2]], GOLEM_MOSS.base)
}

/** A leather bandolier with powder flasks across the gunner's chest. */
function golemGunnerGear(canvas) {
  const strap = material('#7a4a2c')
  canvas.line([9, 15], [25, 29], 1.6, strap, { edge: false })
  for (const [x, y] of [[13, 19], [17, 22], [21, 26]]) canvas.dots([[x, y]], GOLD.base)
  canvas.rect(25, 24, 27, 27, material('#4a3a2a'))
}

const GOLEM_PICTURES = {
  golem: golem(),
  golem_guardian: golem(golemGuardianGear),
  golem_gunner: golem(golemGunnerGear),
}

// --- Drakes (fire, ice and poison) ---

/**
 * A small winged drake in flight, facing left: a long neck and horned head,
 * a body with a paler belly, two bat-like wings spread up behind it (the far
 * one a shade darker), short legs tucked under and a barbed tail. Each kind
 * adds its own element around its jaws: embers, frost or dripping venom.
 */
function drake(colors, element) {
  return (canvas) => {
    const scales = material(colors.scales)
    const wing = material(colors.wing)
    const farWing = material(tint(colors.wing, -0.3))
    const belly = material(colors.belly)
    const horn = material(colors.horn)
    // The far wing, peeking out above and behind the near one.
    canvas.polygon([[20, 15], [25, 1], [28, 6], [34, 6], [31, 12], [33, 15], [28, 17]], farWing)
    // The tail, curling down and back to a barb.
    canvas.line([26, 23], [31, 27], 2.5, scales)
    canvas.line([31, 27], [34, 31], 1.6, scales)
    canvas.polygon([[33, 30], [35, 34], [31, 33]], horn)
    // The body, with its pale belly.
    canvas.ellipse(20, 22, 8, 5, scales)
    canvas.ellipse(18, 24.5, 5.5, 2.2, belly, { edge: false })
    // Short legs tucked under, with little claws.
    for (const [x0, x1] of [[15, 13], [23, 23]]) {
      canvas.line([x0, 26], [x1, 30], 2, scales)
      canvas.dots([[x1 - 1, 31], [x1 + 1, 31]], colors.horn)
    }
    // The near wing: a skin stretched between three bony fingers, spread up from the shoulder.
    const shoulder = [19, 17]
    // The skin's edge dips in between the fingers (a bat's scalloped wing).
    canvas.polygon([shoulder, [11, 2], [16, 6], [21, 1], [23, 8], [30, 9], [25, 13], [24, 17]], wing)
    const bone = material(tint(colors.wing, -0.4))
    for (const tip of [[11, 2], [21, 1], [30, 9]]) canvas.line(shoulder, tip, 1.2, bone, { edge: false })
    canvas.dots([[11, 2], [21, 1], [30, 9]], colors.horn)
    // The neck, reaching forward and up to the head.
    canvas.line([14, 20], [9, 14], 3.5, scales)
    canvas.dots([[12, 19], [10, 17]], colors.belly)
    // The head: a wedge of a snout pointing left, two swept-back horns, a glowing eye.
    canvas.ellipse(8, 11, 4, 3, scales)
    canvas.polygon([[5, 9], [1, 11], [1, 13], [6, 14]], scales)
    canvas.line([10, 9], [14, 5], 1.4, horn)
    canvas.line([8, 8], [11, 4], 1.2, horn)
    canvas.dots([[7, 10]], colors.eye)
    canvas.dots([[2, 11]], SHADOW)
    element(canvas)
  }
}

/** Embers puffing out of a fire drake's jaws. */
function drakeEmbers(canvas) {
  canvas.dots([[0, 15], [2, 16], [1, 18]], '#fb923c')
  canvas.dots([[0, 17], [3, 18]], '#fde047')
  canvas.dots([[19, 21], [22, 22]], '#fdba74')
}

/** Frost crystals on an ice drake's wings and a cold mist off its jaws. */
function drakeFrost(canvas) {
  canvas.dots([[0, 15], [2, 16], [1, 17]], '#e0f2fe')
  for (const [x, y] of [[15, 7], [23, 6], [26, 11]]) canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#ffffff')
}

/** Green venom dripping from a poison drake's jaws. */
function drakeVenom(canvas) {
  canvas.dots([[2, 15], [2, 16], [4, 15], [4, 17], [4, 18]], '#a3e635')
  canvas.dots([[2, 18], [4, 20]], '#d9f99d')
  canvas.dots([[18, 21], [21, 23]], '#365314')
}

const DRAKE_PICTURES = {
  fire_drake: drake({ scales: '#b91c1c', wing: '#ea580c', belly: '#f59e0b', horn: '#fcd34d', eye: '#fde047' }, drakeEmbers),
  ice_drake: drake({ scales: '#7fb3e0', wing: '#bfdbfe', belly: '#e0f2fe', horn: '#f8fafc', eye: '#22d3ee' }, drakeFrost),
  poison_drake: drake({ scales: '#4d7c0f', wing: '#65a30d', belly: '#bef264', horn: '#d9f99d', eye: '#facc15' }, drakeVenom),
}

// --- Chaos siren ---
// A horned, bat-winged demon woman in dark plate and a long robe, riding a black pegasus, facing left.
// She's fully covered: a high-collared breastplate, long sleeves and a robe that hangs down the horse's side.
const PEGASUS = material('#2b2535')
const FAR_PEGASUS = material('#1f1a28')
const PEGASUS_MANE = material('#6d28d9')
const FEATHER = material('#4a4058')
const SIREN_SKIN = material('#d4b4d8')
const SIREN_HAIR = material('#4c1d3d')
const SIREN_ARMOR = material('#3a3050')
const SIREN_ROBE = material('#5b1730')
const BAT_WING = material('#8b1e3f')
const HORN = material('#e3d7c3')
const SIREN_GLOW = '#f472b6'

/** The black pegasus side on, facing left: far legs, a flowing violet tail, body, near legs, neck, head with a pink-glowing eye and a violet mane. */
function blackPegasus(canvas) {
  for (const [from, to] of [[[27, 24], [30, 35]], [[14, 24], [16, 35]]]) canvas.line(from, to, 2, FAR_PEGASUS, { edge: false })
  canvas.line([28, 20], [33, 24], 2.5, PEGASUS_MANE, { edge: false })
  canvas.line([33, 24], [34, 31], 2, PEGASUS_MANE, { edge: false })
  canvas.ellipse(21, 22, 9, 4.5, PEGASUS)
  canvas.line([26, 24], [27, 29], 3, PEGASUS)
  canvas.line([27, 29], [26, 35], 2, PEGASUS)
  canvas.line([13, 24], [12, 35], 2.5, PEGASUS)
  for (const x of [11, 25]) canvas.rect(x, 34, x + 2, 35, material('#6b6478'))
  canvas.line([14, 20], [9, 11], 4, PEGASUS)
  canvas.polygon([[10, 8], [6, 9], [2, 15], [3, 17], [6, 16], [11, 12]], PEGASUS)
  canvas.polygon([[9, 8], [10, 5], [11, 9]], PEGASUS)
  for (let i = 0; i < 4; i++) canvas.line([11 + i, 8 + i * 3], [15 + i, 9 + i * 3], 1.5, PEGASUS_MANE, { edge: false })
  canvas.dots([[7, 11]], SIREN_GLOW)
  canvas.dots([[3, 15]], SHADOW)
}

/** A feathered wing raised up and back from the pegasus's shoulders: long dark feathers with pale tips. */
function pegasusWing(canvas) {
  canvas.polygon([[20, 20], [27, 13], [33, 8], [35, 9], [34, 13], [32, 17], [28, 21]], FEATHER)
  for (let i = 0; i < 4; i++) {
    const tip = [35 - i * 1.5, 10 + i * 3]
    canvas.line([24, 19], tip, 1, material(tint(FEATHER.base, -0.35)), { edge: false })
    canvas.dots([tip.map(Math.round)], '#a79bbd')
  }
}

/** A bat wing rising from the rider's back: dark red skin stretched between three bony fingers. */
function sirenBatWing(canvas) {
  canvas.polygon([[22, 11], [24, 4], [27, 0], [31, 1], [30, 4], [32, 6], [29, 8], [29, 11], [25, 13]], BAT_WING)
  for (const tip of [[27, 0], [31, 1], [32, 6]]) canvas.line([23, 10], tip, 1, material('#3b0d1f'), { edge: false })
  canvas.dots([[27, 0]], HORN.base)
}

/**
 * The rider, facing left: a long dark-red robe down the horse's side, a dark breastplate with a high
 * crimson collar and long sleeves, her arm reaching forward with pale clawed fingers, a pale violet
 * face with a glowing pink eye, long dark hair down her back, and two horns curving back.
 */
function sirenRider(canvas) {
  canvas.polygon([[17, 16], [24, 16], [26, 28], [23, 27], [20, 29], [17, 27]], SIREN_ROBE)
  canvas.polygon([[17, 8], [23, 8], [24, 17], [16, 17]], SIREN_ARMOR)
  canvas.rect(17, 8, 22, 9, material('#be123c'), { edge: false })
  canvas.line([18, 11], [13, 14], 2.2, SIREN_ARMOR)
  canvas.line([13, 14], [10, 13], 1.6, SIREN_ARMOR)
  canvas.dots([[9, 12], [9, 13], [8, 14]], SIREN_SKIN.light)
  canvas.polygon([[19, 2], [23, 2], [25, 6], [24, 13], [21, 11], [20, 6]], SIREN_HAIR)
  canvas.ellipse(19, 5, 2.6, 3, SIREN_SKIN)
  canvas.polygon([[16.5, 3], [19, 1.5], [22, 2.5], [21, 5], [19, 3.5]], SIREN_HAIR, { edge: false })
  canvas.dots([[17, 5]], SIREN_GLOW)
  canvas.dots([[17, 7]], SIREN_SKIN.shade)
  for (const [root, bend, tip] of [[[18, 2], [18, 0], [16, 0]], [[20, 2], [21, 0], [23, 0]]]) {
    canvas.line(root, bend, 1.3, HORN, { edge: false })
    canvas.line(bend, tip, 1, HORN, { edge: false })
  }
}

/** The chaos siren on her black pegasus: wings behind, then the horse, then the rider. */
function chaosSiren(canvas) {
  sirenBatWing(canvas)
  pegasusWing(canvas)
  blackPegasus(canvas)
  sirenRider(canvas)
}

// ---------------------------------------------------------------------------
// Dr Warmachine (a quest villain with a picture of its own, see BOSS_PICTURES in src/config/enemies.ts)
// ---------------------------------------------------------------------------

/**
 * Draws a picture facing right, then flips it so it faces left, toward the
 * party. Handy for machines, whose shapes are easier to lay out front-right.
 */
function facingLeft(draw) {
  return (canvas) => {
    const right = new Canvas(SIZE, SIZE)
    draw(right)
    right.pixels.forEach((row, y) => row.forEach((color, x) => color && canvas.set(SIZE - 1 - x, y, color)))
  }
}

/**
 * Dr Warmachine: a small armored steam train (the colours of its sprite sheet,
 * scripts/sprites/enemies/dr-warmachine.mjs). Three red wheels with a brass
 * rod, a maroon cab with the goggled doctor in its window, a black smokestack,
 * a grey riveted boiler with a glowing furnace grille, a plough at the front
 * with the flamethrower's nozzle above it, and on top a big domed turret with
 * a long cannon.
 */
function drWarmachine(canvas) {
  const armor = material('#5c6273')
  const darkArmor = material('#3e4250')
  const iron = material('#2e323c')
  const brass = material('#c9a03a')
  const turretSteel = material('#4a5468')
  const rivet = '#e2c56a'
  const fire = '#f97316'
  // Wheels and the rod joining them.
  for (const x of [8, 17, 26]) {
    canvas.ellipse(x, 31, 4, 4, material('#8b1e2c'))
    canvas.ellipse(x, 31, 1.2, 1.2, iron, { edge: false })
  }
  canvas.line([8, 32], [26, 32], 1.2, brass, { edge: false })
  canvas.rect(2, 26, 31, 27, iron)
  // The cab, with the doctor in goggles at the window.
  canvas.rect(1, 12, 10, 26, material('#6b2f2f'))
  canvas.rect(0, 10, 11, 12, darkArmor)
  canvas.rect(4, 14, 7, 18, material('#f5c26b'), { edge: false })
  canvas.ellipse(5.5, 16.5, 1.5, 1.5, material('#d9a47a'), { edge: false })
  canvas.dots([[4, 15], [6, 15]], brass.light)
  canvas.dots([[3, 14], [8, 14]], '#f3f4f6')
  // The smokestack, with a puff of smoke.
  canvas.rect(9, 5, 11, 16, iron)
  canvas.rect(8, 4, 12, 5, iron)
  canvas.ellipse(10, 1.5, 2, 1.5, material('#8b8f99'), { edge: false })
  // The boiler, its furnace grille, the plough and the flamethrower's nozzle.
  canvas.rect(10, 16, 29, 26, armor)
  canvas.ellipse(29, 21, 2, 5, darkArmor)
  for (const x of [15, 22]) canvas.rect(x, 16, x, 26, brass, { edge: false })
  for (let x = 12; x <= 28; x += 3) canvas.dots([[x, 18]], rivet)
  canvas.rect(30, 19, 31, 23, material('#7c2d12'), { edge: false })
  canvas.dots([[30, 20], [31, 22]], fire)
  canvas.polygon([[28, 28], [32, 28], [35, 35], [28, 35]], darkArmor)
  canvas.rect(31, 24, 33, 25, brass)
  canvas.dots([[34, 24]], fire)
  // The big domed turret and its long cannon.
  canvas.rect(12, 14, 27, 16, brass)
  canvas.line([23, 10], [32, 8], 4, iron)
  canvas.rect(32, 6, 34, 11, brass)
  canvas.ellipse(19, 10, 7, 5, turretSteel)
  canvas.rect(13, 11, 25, 11, brass, { edge: false })
  canvas.rect(21, 8, 24, 8, iron, { edge: false })
  canvas.dots([[15, 9], [19, 6], [17, 13], [22, 13]], rivet)
}

const ENEMY_PICTURES = {
  skeleton: skeleton(),
  skeleton_archer: skeleton(archerHood),
  skeleton_rifleman: skeleton(tricorn),
  skeleton_mortarman: skeleton(mortarmanGear),
  spearman: skeleton(spearmanGear),
  armored_skeleton: skeleton(heavyArmor),
  bone_hound: boneHound,
  bone_priest: skeleton((canvas) => {
    priestRobes(canvas)
    skull(canvas)
    canvas.line([12, 17], [9, 25], 2, BONE)
    canvas.line([24, 17], [27, 25], 2, BONE)
  }),
  rock_troll: troll(material('#8a8f99'), true),
  club_troll: troll(material('#6b8f4e'), false),
  troll_mortarman: (canvas) => {
    troll(material('#8c6e4a'), false)(canvas)
    shoulderPad(canvas)
  },
  ice_wizard: (canvas) => {
    caster('#3b82c4', '#7dd3fc', 'pointed')(canvas)
    frost(canvas)
  },
  necromancer: (canvas) => {
    caster('#4c1d95', '#4ade80', 'hood')(canvas)
    skullPendant(canvas)
  },
  powder_keg: skeleton(() => {}, kegOnBack),
  wraith,
  bog_slime: bogSlime,
  grave_worm: graveWorm,
  bandit: bandit('#6b5a3a', banditHood('#5a4632')),
  bandit_archer: bandit('#4a5e34', banditHood('#3f6a32')),
  bandit_brute: bandit('#5a3a3a', bruteMail),
  bandit_musketeer: bandit('#3a4a5e', slouchHat),
  undead_knight: undeadKnight,
  mounted_undead_knight: mountedUndeadKnight,
  mounted_skeleton: mountedSkeleton,
  mounted_troll: mountedTroll,
  giant_spider: giantSpider,
  // Automatons: Dr Warmachine's robots (see the automaton functions above).
  automaton: automaton(automatonCrest),
  automaton_archer: automaton(() => {}, automatonQuiver),
  automaton_rifleman: automaton(automatonAntenna),
  automaton_mortarman: automaton(automatonStrap, automatonSmokestack),
  ...GOLEM_PICTURES,
  ...DRAKE_PICTURES,
  chaos_siren: chaosSiren,
  boss: (canvas) => {
    bossCape(canvas)
    skeletonBody(canvas)
    kingly(canvas)
    skull(canvas)
    kingly(canvas)
  },
  // Dr Warmachine: a quest villain drawn as its own picture instead of the boss above.
  dr_warmachine: facingLeft(drWarmachine),
}

// ---------------------------------------------------------------------------
// Naeruhn, the dragon boss
// ---------------------------------------------------------------------------

/**
 * The dragon boss's still picture: its sprite sheet's first idle frame
 * (scripts/sprites/enemies/dragon.mjs), drawn 3/4 size to fit 36 x 36, then
 * turned round to face left like the other enemies. One drawing, so the two never drift apart.
 */
function dragon(canvas) {
  dragonSprite.draw(shrunk(canvas, SIZE / FRAME), dragonSprite.rows.idle[0])
  for (const row of canvas.pixels) row.reverse()
}

/** A stand-in canvas that draws every shape `scale` times smaller onto the real one. */
function shrunk(canvas, scale) {
  const at = ([x, y]) => [x * scale, y * scale]
  return {
    ellipse: (cx, cy, rx, ry, mat, options) => canvas.ellipse(cx * scale, cy * scale, rx * scale, ry * scale, mat, options),
    polygon: (points, mat, options) => canvas.polygon(points.map(at), mat, options),
    line: (from, to, width, mat, options) => canvas.line(at(from), at(to), Math.max(1, width * scale), mat, options),
    rect: (x0, y0, x1, y1, mat, options) => canvas.polygon([at([x0, y0]), at([x1 + 1, y0]), at([x1 + 1, y1 + 1]), at([x0, y1 + 1])], mat, options),
    dots: (points, color) => canvas.dots(points.map((point) => at(point).map(Math.floor)), color),
  }
}

ENEMY_PICTURES.dragon = dragon

// ---------------------------------------------------------------------------
// The Lich of Ehramast and its thralls
// ---------------------------------------------------------------------------

/**
 * A still picture made from a sprite sheet's first idle frame, the way the dragon's is:
 * drawn 3/4 size to fit 36 x 36, then turned round to face left like the other enemies.
 */
function fromSpriteSheet(sprite) {
  return (canvas) => {
    sprite.draw(shrunk(canvas, SIZE / FRAME), sprite.rows.idle[0])
    for (const row of canvas.pixels) row.reverse()
  }
}

// The Lich of Ehramast: a robed skeleton king with an iron crown and a glowing green phylactery.
ENEMY_PICTURES.lich = fromSpriteSheet(lichSprite)
// A thrall: a hunched, grey-green corpse in rags, reaching out with both arms.
ENEMY_PICTURES.thrall = fromSpriteSheet(thrallSprite)

/** Draws one enemy, then the dark outline around it. */
function drawEnemy(draw) {
  const canvas = new Canvas(SIZE, SIZE)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [kind, draw] of Object.entries(ENEMY_PICTURES)) writeFileSync(join(OUT_DIR, `${kind}.svg`), drawEnemy(draw))
console.log('Drew', Object.keys(ENEMY_PICTURES).length, 'enemy pictures at', `${SIZE} x ${SIZE}.`)
