/**
 * Skeleton enemies: one shared bony body and skull, and what each kind adds
 * on top (a hood, a hat, armor, robes, a keg on its back, or the boss's crown and cape).
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'
import { BONE, IRON, DARK_IRON, GOLD, WOOD, DARK, SHINE, glowingEyes } from './shared.mjs'

/** A skull: a round head, a jaw with teeth, dark eye holes with a red glow, and a nose hole. */
const skull = (canvas, cx = 18, cy = 9, bone = BONE) => {
  canvas.ellipse(cx, cy, 6, 5.5, bone)
  canvas.rect(cx - 3, cy + 4, cx + 2, cy + 6, bone)
  for (let x = cx - 2; x <= cx + 1; x += 2) canvas.dots([[x, cy + 5]], bone.edge)
  glowingEyes(canvas, cx, cy - 1, 2.5, '#f87171')
  canvas.dots([[cx - 0.5 | 0, cy + 2]], SHADOW)
}

/** A skeleton's body: spine, ribs, pelvis, bony arms and legs. */
const skeletonBody = (canvas, bone = BONE) => {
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
const skeleton = (extras = () => {}, behind = () => {}) => {
  return (canvas) => {
    behind(canvas)
    skeletonBody(canvas)
    skull(canvas)
    extras(canvas)
  }
}

/** A green hood with a little cape, for the archer. */
const archerHood = (canvas) => {
  const hood = material('#3f7a3a')
  canvas.polygon([[11, 10], [13, 3], [18, 1], [23, 3], [25, 10], [23, 8], [18, 5], [13, 8]], hood)
  canvas.polygon([[12, 15], [24, 15], [26, 22], [10, 22]], hood)
  canvas.dots([[14, 4]], tint(hood.base, 0.4))
}

/** A black three-cornered hat with a gold trim, for the rifleman. */
const tricorn = (canvas) => {
  const felt = material('#2a2a3a')
  canvas.polygon([[8, 6], [18, 1], [28, 6], [24, 7], [18, 5], [12, 7]], felt)
  canvas.rect(13, 3, 23, 5, felt)
  canvas.rect(12, 6, 24, 6, GOLD, { edge: false })
}

/** A dented iron kettle hat with a wide brim, and a leather strap across the ribs, for the mortarman. */
const mortarmanGear = (canvas) => {
  const strap = material('#7a4a2c')
  canvas.line([12.5, 16], [21, 26], 1.6, strap, { edge: false })
  canvas.dots([[17, 21]], GOLD.base)
  canvas.ellipse(18, 3.5, 5.5, 3.5, IRON)
  canvas.rect(9, 5, 27, 6, IRON)
  canvas.dots([[20, 2], [21, 2]], IRON.shade)
  canvas.dots([[15, 2]], SHINE)
}

/** An iron helmet and a round wooden shield with an iron boss, for the spearman. */
const spearmanGear = (canvas) => {
  canvas.ellipse(18, 5, 7, 4, IRON)
  canvas.rect(11, 5, 25, 6, DARK_IRON)
  canvas.dots([[15, 3]], SHINE)
  canvas.ellipse(10, 22, 6, 7, material('#8a5a34'))
  canvas.ellipse(10, 22, 2, 2, IRON)
  canvas.rect(4, 21, 16, 22, GOLD, { edge: false })
}

/** A full iron helmet with a slit, and a breastplate and pauldrons, for the armored skeleton. */
const heavyArmor = (canvas) => {
  canvas.polygon([[12, 16], [24, 16], [23, 26], [13, 26]], IRON)
  for (const x of [11, 25]) canvas.ellipse(x, 17, 4, 3, DARK_IRON)
  canvas.ellipse(18, 8, 7, 7, IRON)
  canvas.rect(13, 8, 23, 9, DARK, { edge: false })
  canvas.dots([[15, 8], [21, 8]], '#f87171')
  canvas.rect(17, 2, 18, 14, DARK_IRON, { edge: false })
  canvas.dots([[14, 4]], SHINE)
}

/** A long white robe with gold trim and a tall mitre with a cross, for the priest. */
const priestRobes = (canvas) => {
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
const kegOnBack = (canvas) => {
  canvas.ellipse(24, 20, 7, 8, WOOD)
  for (const y of [15, 25]) canvas.rect(17, y, 31, y, DARK_IRON, { edge: false })
  canvas.line([28, 12], [31, 6], 1, material('#e8e0c8'), { edge: false })
  canvas.dots([[31, 5], [32, 4], [30, 4], [31, 3]], '#fde68a')
}

/** A gold crown with red gems and a dark red cape, for the boss. */
const kingly = (canvas) => {
  canvas.polygon([[11, 4], [13, -1], [15, 2], [18, -2], [21, 2], [23, -1], [25, 4]], GOLD)
  canvas.dots([[18, 1], [13, 2], [23, 2]], '#e11d48')
  canvas.polygon([[12, 15], [24, 15], [27, 34], [9, 34]], material('#6d28d9'))
  canvas.rect(17, 15, 18, 34, GOLD, { edge: false })
}

/** A long dark red cape behind the boss. */
const bossCape = (canvas) => {
  canvas.polygon([[10, 14], [26, 14], [32, 35], [4, 35]], material('#9f1239'))
}

/** Every skeleton's picture, by enemy kind. */
export const SKELETON_PICTURES = {
  skeleton: skeleton(),
  skeleton_archer: skeleton(archerHood),
  skeleton_rifleman: skeleton(tricorn),
  skeleton_mortarman: skeleton(mortarmanGear),
  spearman: skeleton(spearmanGear),
  armored_skeleton: skeleton(heavyArmor),
  bone_priest: skeleton((canvas) => {
    priestRobes(canvas)
    skull(canvas)
    canvas.line([12, 17], [9, 25], 2, BONE)
    canvas.line([24, 17], [27, 25], 2, BONE)
  }),
  powder_keg: skeleton(() => {}, kegOnBack),
  boss: (canvas) => {
    bossCape(canvas)
    skeletonBody(canvas)
    kingly(canvas)
    skull(canvas)
    kingly(canvas)
  },
}
