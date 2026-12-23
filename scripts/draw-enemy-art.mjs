/**
 * Draws the enemy pictures (public/art/enemies/<kind>.svg) at 36 x 36 pixels,
 * three times the old 12 x 12 figures, so each kind of enemy looks different.
 * Run it with:  node scripts/draw-enemy-art.mjs
 *
 * It uses the shaded-shape canvas the armor and weapons use (see
 * scripts/pixel-canvas.mjs). Skeletons share one body and add their own
 * hat, hood, armor or keg. Monsters (the hound, trolls, wraith, slime, worm)
 * have bodies of their own. Bandits share one human body (a masked face,
 * a tunic, boots) and add their own hood, hat or armor. Weapons are separate pictures drawn beside the
 * enemy on the grid (see scripts/draw-weapon-art.mjs and src/config/enemies.ts).
 *
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, SHADOW, tint } from './pixel-canvas.mjs'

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
  boss: (canvas) => {
    bossCape(canvas)
    skeletonBody(canvas)
    kingly(canvas)
    skull(canvas)
    kingly(canvas)
  },
}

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
