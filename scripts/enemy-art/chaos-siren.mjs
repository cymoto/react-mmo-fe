/**
 * The chaos siren: a horned, bat-winged demon woman in dark plate and a long
 * robe, riding a black pegasus, facing left. She's fully covered: a
 * high-collared breastplate, long sleeves and a robe that hangs down the horse's side.
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'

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
const blackPegasus = (canvas) => {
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
const pegasusWing = (canvas) => {
  canvas.polygon([[20, 20], [27, 13], [33, 8], [35, 9], [34, 13], [32, 17], [28, 21]], FEATHER)
  for (let i = 0; i < 4; i++) {
    const tip = [35 - i * 1.5, 10 + i * 3]
    canvas.line([24, 19], tip, 1, material(tint(FEATHER.base, -0.35)), { edge: false })
    canvas.dots([tip.map(Math.round)], '#a79bbd')
  }
}

/** A bat wing rising from the rider's back: dark red skin stretched between three bony fingers. */
const sirenBatWing = (canvas) => {
  canvas.polygon([[22, 11], [24, 4], [27, 0], [31, 1], [30, 4], [32, 6], [29, 8], [29, 11], [25, 13]], BAT_WING)
  for (const tip of [[27, 0], [31, 1], [32, 6]]) canvas.line([23, 10], tip, 1, material('#3b0d1f'), { edge: false })
  canvas.dots([[27, 0]], HORN.base)
}

/**
 * The rider, facing left: a long dark-red robe down the horse's side, a dark breastplate with a high
 * crimson collar and long sleeves, her arm reaching forward with pale clawed fingers, a pale violet
 * face with a glowing pink eye, long dark hair down her back, and two horns curving back.
 */
const sirenRider = (canvas) => {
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
const chaosSiren = (canvas) => {
  sirenBatWing(canvas)
  pegasusWing(canvas)
  blackPegasus(canvas)
  sirenRider(canvas)
}

/** The chaos siren's picture, by enemy kind. */
export const SIREN_PICTURES = {
  chaos_siren: chaosSiren,
}
