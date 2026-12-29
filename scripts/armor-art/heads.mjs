/**
 * Armor heads: the big helmet or hood (drawn last, in front of the neck).
 * Helmets hide the face. Hoods are dark inside with two glinting anime eyes,
 * so no face (and no gender) shows.
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'
import { arcPoints, ringPattern, shine, smallGems } from './details.mjs'

/** A rounded great helm: a gold ridge, a red plume sweeping back, and a visor slit with glinting eyes. */
export const drawPlateHelm = (canvas, look) => {
  const plume = material('#d83a3a')
  canvas.line([36, 8], [52, 4], 6, plume)
  canvas.line([50, 4], [60, 12], 5, plume)
  canvas.line([58, 11], [62, 22], 4, plume)
  canvas.ellipse(36, 26, 21, 20, look.main)
  canvas.rect(34, 6, 37, 24, look.trim)
  canvas.rect(16, 25, 55, 33, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  canvas.eyes(36, 27, 7, look.eyes)
  canvas.rect(34, 34, 37, 44, look.trim)
  // Gold cheek guards along the bottom rim.
  for (const side of [-1, 1]) canvas.line([36 + side * 9, 43], [36 + side * 18, 36], 2, look.trim, { edge: false })
  shine(canvas, 22, 13)
  // Gem tiers: a small gem on each side of the helm, either side of the ridge.
  smallGems(canvas, look.gems, [[26, 17], [45, 17]])
}

/** A round helmet with a brim and nose guard, over a mail hood that hangs to the shoulders. */
export const drawChainHelm = (canvas, look) => {
  // The mail hood: a checked ring pattern, two pixels per ring.
  canvas.ellipse(36, 30, 21, 19, look.main, { flat: true })
  ringPattern(canvas, 15, 11, 57, 49, look.main.shade)
  canvas.ellipse(36, 30, 12, 11, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  canvas.eyes(36, 28, 6, look.eyes)
  // The helmet: a dome cut off by a brim, with a nose guard down the middle.
  canvas.polygon(arcPoints(36, 22, 19, 17, Math.PI, 2 * Math.PI), look.steel)
  // The brim is the helmet's metal rim: it takes the tier's colour when the look has a rim.
  canvas.rect(15, 20, 56, 24, look.rim ?? look.trim)
  canvas.rect(34, 24, 37, 36, look.steel)
  shine(canvas, 24, 10)
  // Gem tiers: a small gem on each side of the dome, and one where the nose guard meets the brim.
  smallGems(canvas, look.gems, [[25, 15], [45, 15], [35, 21]])
}

/** A closed leather helmet: round goggles with shining glass on a strap, and a face guard. */
export const drawLeatherHelm = (canvas, look) => {
  canvas.ellipse(36, 26, 20, 20, look.main)
  canvas.rect(16, 23, 55, 27, look.trim)
  for (const side of [-1, 1]) {
    // The goggles' metal frames (the tier's metal when the look has one).
    canvas.ellipse(36 + side * 9, 25, 6.5, 6, look.metal ?? material('#6a6f7a'))
    canvas.ellipse(36 + side * 9, 25, 4.5, 4, material('#7dd3fc'), { edge: false })
    canvas.dots([[36 + side * 9 - 3, 23], [36 + side * 9 - 2, 22], [36 + side * 9 - 2, 23]], '#f0fffc')
  }
  canvas.polygon([[20, 34], [52, 34], [48, 44], [24, 44]], material(tint(look.main.base, -0.1)))
  shine(canvas, 22, 12)
  // Gem tiers: a small gem in the middle of the goggle strap, and one on the face guard.
  smallGems(canvas, look.gems, [[35, 24], [35, 38]])
}

/** A big pointed hood with a dark inside, glinting eyes, and a collar clasp. */
export const drawHood = (canvas, look, { visor = false } = {}) => {
  canvas.polygon([[36, 2], [48, 10], [56, 26], [54, 42], [18, 42], [16, 26], [24, 10]], look.main)
  canvas.ellipse(36, 30, 13, 12, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  if (visor) canvas.rect(26, 28, 45, 30, look.trim, { edge: false })
  else canvas.eyes(36, 27, 6, look.eyes)
  // The collar band is trim (the tier's colour when the look has a rim), held by a gem clasp.
  canvas.polygon([[18, 40], [54, 40], [50, 47], [22, 47]], look.rim ?? look.trim)
  canvas.ellipse(35.5, 44, 2.5, 2.5, material(look.gem), { edge: false })
  shine(canvas, 26, 9)
  // Gem tiers: a small gem set into the collar on each side of the clasp.
  smallGems(canvas, look.gems, [[26, 43], [44, 43]])
}

/**
 * A snug hood (the combat suit's): rounded and close to the head instead of pointed,
 * a dark opening with glinting eyes, and a wrap of the suit's trim round the neck.
 */
export const drawSnugHood = (canvas, look) => {
  canvas.ellipse(36, 25, 19, 20, look.main)
  // A seam over the top of the hood, front to back.
  canvas.line([36, 6], [36, 16], 1, { ...look.main, light: look.main.shade, base: look.main.shade, edge: look.main.shade }, { edge: false })
  canvas.ellipse(36, 29, 12, 11, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  canvas.eyes(36, 26, 6, look.eyes)
  canvas.polygon([[22, 40], [50, 40], [47, 47], [25, 47]], look.trim)
  // The tiers add a metal clasp to the neck wrap (and a small gem in it on gem tiers).
  if (look.clasp) canvas.ellipse(36, 44, 3, 2.5, look.clasp)
  smallGems(canvas, look.gems, [[35, 43]])
  shine(canvas, 24, 11)
}

/** A bandit's red bandana: tied round the head with tails flying, a mask over the lower face, and a dark eye gap. */
export const drawBandanaHead = (canvas, look) => {
  // The knot's two tails, flying out behind.
  canvas.line([16, 18], [6, 12], 4, look.main)
  canvas.line([16, 21], [7, 24], 3.5, look.main)
  canvas.ellipse(36, 26, 20, 19, look.main)
  // The eye gap between the head wrap and the face mask.
  canvas.rect(18, 23, 54, 30, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  canvas.eyes(36, 24, 7, look.eyes)
  // White dots on the cloth, like an old bandana's print.
  canvas.dots([[28, 13], [40, 11], [46, 17], [24, 36], [36, 39], [46, 35]], tint(look.main.base, 0.55))
  canvas.polygon([[24, 41], [48, 41], [45, 47], [27, 47]], look.trim)
  shine(canvas, 24, 12)
}

/** A bandit scout's ragged hood: pointed like the others, with torn edges and a scarf pulled over the face. */
export const drawRaggedHood = (canvas, look) => {
  drawHood(canvas, look)
  // Torn notches along the hood's bottom edge.
  for (const x of [20, 27, 45, 52]) canvas.polygon([[x - 2, 47], [x + 2, 47], [x, 44]], { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }, { edge: false })
  // The scarf over the mouth and nose, below the eyes.
  canvas.polygon([[24, 33], [48, 33], [46, 41], [26, 41]], look.trim)
  canvas.dots([[30, 36], [34, 37], [38, 36], [42, 37]], look.trim.shade)
}

/** A bandit brute's dented iron pot helm with rivets, over a dark face, and a shaggy fur collar. */
export const drawPotHelmAndFur = (canvas, look) => {
  // The dark face under the helm.
  canvas.ellipse(36, 30, 15, 12, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  canvas.eyes(36, 28, 6, look.eyes)
  // The helm: a squat dome with a wide brim, and a dent on one side.
  canvas.polygon(arcPoints(36, 23, 18, 16, Math.PI, 2 * Math.PI), look.steel)
  canvas.ellipse(46, 15, 3, 2.5, material(tint(look.steel.base, -0.3)), { edge: false })
  canvas.rect(14, 21, 57, 25, material(tint(look.steel.base, -0.15)))
  canvas.dots([[18, 23], [26, 23], [36, 23], [46, 23], [54, 23]], tint(look.steel.base, 0.5))
  // The fur collar: shaggy lumps all round the neck.
  for (const x of [20, 27, 34, 41, 48]) canvas.ellipse(x + 2, 43, 5, 4.5, look.trim)
  shine(canvas, 24, 12)
}

/**
 * The pirate mercenary's head (a troop outfit): a tanned face with one fierce eye under a
 * heavy brow, a black eyepatch on a strap over the other, a dark beard, a gold earring,
 * and a red bandana with white dots knotted at the back, its tails flying.
 * Unlike the hoods and helmets it shows a face: n asked for a buff shirtless guy.
 */
export const drawPirateHead = (canvas, look) => {
  const skin = look.main
  const bandana = material('#d0342c')
  const dark = { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }
  // The bandana's knot tails, flying out behind, then the face.
  canvas.line([18, 14], [7, 9], 4, bandana)
  canvas.line([18, 17], [8, 22], 3.5, bandana)
  canvas.ellipse(36, 27, 19, 18, skin)
  // The beard round the jaw and chin, with the mouth showing in it.
  canvas.polygon([[18, 30], [24, 35], [48, 35], [54, 30], [50, 42], [36, 46], [22, 42]], material('#2a1c14'))
  canvas.rect(32, 37, 40, 38, { ...skin, light: skin.shade, base: skin.shade, edge: skin.shade }, { edge: false })
  // The bandana over the top of the head, with its dots.
  canvas.polygon([[16, 22], [19, 12], [28, 7], [44, 7], [53, 12], [56, 22], [36, 18]], bandana)
  canvas.ellipse(18, 17, 3.5, 3.5, material(tint(bandana.base, -0.1)))
  canvas.dots([[27, 11], [36, 10], [45, 12], [31, 15], [41, 15], [50, 17]], tint(bandana.base, 0.7))
  // The eyepatch and its strap, then the one eye under its brow.
  canvas.line([20, 18], [52, 31], 1.5, dark, { edge: false })
  canvas.ellipse(29, 27, 4.5, 4, dark)
  canvas.rect(39, 21, 47, 22, material('#2a1c14'), { edge: false })
  canvas.rect(42, 25, 44, 29, dark, { edge: false })
  canvas.dots([[42, 25]], '#ffffff')
  // A gold hoop in the ear.
  canvas.ellipse(17, 34, 2, 2.5, material('#f2c94c'))
  canvas.dots([[17, 34]], null)
}
