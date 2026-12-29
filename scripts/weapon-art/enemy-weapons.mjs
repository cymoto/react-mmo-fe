/** Enemy weapons: not sold anywhere, drawn beside enemies on the grid. */
import { material, SHADOW } from '../pixel-canvas.mjs'
import { STEEL, DARK_STEEL, IRON, WOOD, DARK_WOOD, LEATHER, RED_WRAP, LEAF, SHINE, frame, pen, sparkle, gem, grip, blade } from './tools.mjs'

const RUST = material('#9a7a64')

/** A notched, rusty old sword with a bone grip. */
const rustySword = (canvas) => {
  const f = frame([14, 78], [58, 10])
  canvas.ellipse(...f.at(2), 3.5, 3.5, material('#ece6d2'))
  grip(canvas, f, 4, 17, 5, material('#5a3e22'))
  canvas.polygon(f.points([[17, 11], [20, 11], [20, -11], [17, -11]]), DARK_STEEL)
  blade(canvas, f, 20, f.length + 2, 9, RUST)
  // Notches bitten out of the edge.
  for (const t of [34, 48, 60]) canvas.ellipse(...f.at(t, -4.5), 1.6, 1.6, { base: null, light: null, shade: null, edge: null }, { edge: false })
}

/** A long spear: a wooden shaft with iron bands and a leaf-shaped steel head. */
const spear = (canvas) => {
  const f = frame([10, 82], [62, 4])
  canvas.line(f.at(0), f.at(f.length - 14), 4, WOOD)
  pen(canvas, f.at(2, 1), f.at(f.length - 16, 1), WOOD.light)
  for (const t of [20, 62]) canvas.polygon(f.points([[t, 3], [t + 3, 3], [t + 3, -3], [t, -3]]), IRON)
  canvas.polygon(f.points([[f.length - 16, 0], [f.length - 10, 6], [f.length + 2, 0], [f.length - 10, -6]]), STEEL)
  pen(canvas, f.at(f.length - 13, 1), f.at(f.length - 1, 0.5), SHINE)
  canvas.polygon(f.points([[f.length - 18, 4], [f.length - 15, 4], [f.length - 15, -4], [f.length - 18, -4]]), RED_WRAP)
}

/** A big rough boulder for throwing, with cracks and moss. */
const rock = (canvas) => {
  canvas.polygon([[14, 56], [10, 40], [20, 26], [38, 22], [56, 30], [62, 48], [52, 64], [28, 68]], material('#8a8f99'))
  canvas.polygon([[22, 34], [34, 28], [44, 32], [34, 38]], material('#a8afbd'), { edge: false })
  pen(canvas, [30, 44], [40, 52], material('#8a8f99').edge)
  pen(canvas, [40, 52], [46, 50], material('#8a8f99').edge)
  canvas.ellipse(20, 58, 6, 3, LEAF, { edge: false })
  sparkle(canvas, 26, 30, 2)
}

/** An ice staff: a pale wooden shaft topped with a jagged ice crystal and snowflakes. */
const iceStaff = (canvas) => {
  const f = frame([16, 82], [48, 22])
  canvas.line(f.at(0), f.at(f.length), 5, material('#c8b89a'))
  const ice = material('#7dd3fc')
  canvas.polygon([[48, 4], [56, 14], [54, 26], [48, 32], [42, 24], [42, 12]], ice)
  canvas.polygon([[48, 4], [48, 32], [42, 24], [42, 12]], material('#bae6fd'), { edge: false })
  for (const [x, y] of [[36, 8], [62, 22], [58, 4]]) sparkle(canvas, x, y, 2, '#e0f2fe')
}

/** A necromancer's staff: a dark crooked shaft with a skull on top and green ghost-fire. */
const skullStaff = (canvas) => {
  const f = frame([16, 82], [46, 26])
  canvas.line(f.at(0), f.at(f.length), 5, material('#3a2a3a'))
  canvas.ellipse(48, 16, 12, 12, material('#14532d'), { edge: false, flat: true })
  canvas.ellipse(48, 18, 8, 7, material('#ece6d2'))
  canvas.rect(44, 23, 51, 26, material('#ece6d2'))
  canvas.rect(43, 16, 45, 18, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }, { edge: false })
  canvas.rect(50, 16, 52, 18, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }, { edge: false })
  canvas.dots([[44, 17], [51, 17]], '#4ade80')
  sparkle(canvas, 40, 6, 3, '#86efac')
  sparkle(canvas, 60, 10, 2, '#86efac')
}

/** The boss's dark blade: a black greatsword with a purple edge glow and a red gem. */
const darkBlade = (canvas) => {
  const f = frame([14, 80], [60, 6])
  canvas.ellipse(...f.at(2), 4, 4, material('#7c3aed'))
  grip(canvas, f, 4, 18, 5, material('#2a2a3a'))
  canvas.polygon(f.points([[18, 16], [22, 13], [22, -13], [18, -16], [20, 0]]), material('#4c1d95'))
  gem(canvas, ...f.at(20, 0), 3, '#e11d48')
  blade(canvas, f, 22, f.length + 4, 12, material('#3a3a4a'))
  pen(canvas, f.at(24, 5), f.at(f.length - 12, 5), '#c084fc')
  sparkle(canvas, ...f.at(f.length - 6, -4).map(Math.round), 3, '#e9d5ff')
}

// --- Golem weapons (stone-club, stone-maul-and-shield) ---

const STONE = material('#8f8574')
const DARK_STONE = material('#62584b')
const MOSS = material('#5f8a3a')
const RUNE_GLOW = '#fbbf24'

/** A few glowing orange cracks along a ruler: each is a short zigzag from one [t, side] to the next. */
const glowingCracks = (canvas, f, cracks) => {
  for (const crack of cracks) {
    for (let i = 0; i < crack.length - 1; i++) pen(canvas, f.at(...crack[i]), f.at(...crack[i + 1]), RUNE_GLOW)
  }
}

/**
 * A golem's stone club: a rough stone handle bound with a leather strap,
 * widening into a big lumpy boulder head with moss on top and glowing
 * orange cracks (the same glow as a golem's eyes).
 */
const stoneClub = (canvas) => {
  const f = frame([16, 78], [56, 12])
  canvas.polygon(f.points([[2, 4], [26, 5], [40, 12], [52, 14], [64, 10], [68, 0], [64, -11], [50, -14], [38, -11], [26, -5], [2, -4]]), STONE)
  grip(canvas, f, 3, 20, 9, LEATHER)
  // Darker chipped facets on the shaded side of the head, then moss on its lit side.
  canvas.polygon(f.points([[44, -4], [58, -10], [64, -6], [56, -1]]), DARK_STONE, { edge: false })
  canvas.ellipse(...f.at(56, 10), 5, 2.5, MOSS, { edge: false })
  canvas.ellipse(...f.at(46, 11), 3, 2, MOSS, { edge: false })
  glowingCracks(canvas, f, [[[40, 4], [46, 1], [50, 5], [56, 2]], [[54, -6], [60, -3], [64, -5]]])
  pen(canvas, f.at(28, 4), f.at(60, 11), STONE.light)
}

/**
 * A golem guardian's maul and shield: a long stone-headed maul standing
 * behind a big rough slab of stone used as a shield, with moss on its top
 * edge and a glowing rune carved in its middle.
 */
const stoneMaulAndShield = (canvas) => {
  const f = frame([40, 82], [64, 8])
  // The maul's shaft (dark wood), then its blocky stone head at the top.
  canvas.line(f.at(0), f.at(f.length - 10), 5, DARK_WOOD)
  const head = frame(f.at(f.length - 6, 12), f.at(f.length - 6, -12))
  canvas.polygon(head.points([[0, 8], [24, 8], [24, -8], [0, -8]]), STONE)
  canvas.polygon(head.points([[14, 8], [24, 8], [24, -8], [14, -8]]), DARK_STONE, { edge: false })
  glowingCracks(canvas, head, [[[4, 3], [9, -1], [12, 4]]])
  // The stone slab shield in front: a rough six-sided slab, moss on top, a glowing rune.
  canvas.polygon([[4, 28], [22, 20], [42, 26], [44, 56], [26, 72], [6, 60]], STONE)
  canvas.polygon([[26, 46], [44, 50], [44, 56], [26, 72]], DARK_STONE, { edge: false })
  canvas.polygon([[6, 28], [22, 21], [38, 26], [28, 29], [16, 27]], MOSS, { edge: false })
  for (const [a, b] of [[[24, 34], [24, 56]], [[17, 42], [31, 42]], [[18, 36], [30, 50]], [[30, 36], [18, 50]]]) pen(canvas, a, b, RUNE_GLOW)
  pen(canvas, [8, 32], [8, 54], STONE.light)
}

/** Every enemy weapon's picture, by id. */
export const ENEMY_WEAPONS = {
  'rusty-sword': rustySword,
  spear,
  rock,
  'ice-staff': iceStaff,
  'skull-staff': skullStaff,
  'dark-blade': darkBlade,
  'stone-club': stoneClub,
  'stone-maul-and-shield': stoneMaulAndShield,
}
