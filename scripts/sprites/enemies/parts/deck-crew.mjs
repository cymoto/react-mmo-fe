/**
 * Shared pieces for the four deck crew sheets of the boarding battles (n: "custom pixel art
 * for navy rifleman and crew in the land battles"):
 * - navy-rifleman.mjs and navy-sailor.mjs: your ship's men, in the default captain's white and blue,
 * - pirate-rifleman.mjs and pirate-deckhand.mjs: the pirates' men, rougher, like the Pirate Captain.
 *
 * Each is one whole sheet, like the captains' (so it sits with the enemies' files and is mirrored to
 * face left; the board flips it to face the way the unit goes). Each has three rows: idle, attack, and
 * walk, so they stride across the deck when they move, whichever side they fight on.
 *
 * This folder (parts/) holds no sheet of its own: scripts/draw-sprite-sheets.mjs only looks at
 * the .mjs files directly in enemies/, so it skips this one.
 */
import { Canvas, FRAME, POSES, material, tint } from '../../frame.mjs'
import { hairDrawer } from '../../hair.mjs'
import { draw as drawMusketInHand } from '../../weapons/musket.mjs'
import { draw as drawClubInHand } from '../../weapons/wooden-club.mjs'

// ---------------------------------------------------------------------------
// Rows
// ---------------------------------------------------------------------------

/**
 * A rifleman's rows: the heroes' idle and walk poses (the musket carried upright on the shoulder),
 * and for the attack the heroes' shoot-gun poses (raised, aimed, held, fired with a flash).
 * The poses are the very same objects as in POSES, because the musket's drawing finds its
 * firing frame by looking its pose up there.
 */
export const RIFLEMAN_ROWS = { idle: POSES.idle, attack: POSES['shoot-gun'], walk: POSES.walk }

/** A crewman's rows: idle and walk with the club held low, and for the attack the heroes' swing (raised, then brought down). */
export const CLUB_ROWS = { idle: POSES.idle, attack: POSES.swing, walk: POSES.walk }

/** The musket in a rifleman's hands: carried on the shoulder in idle and walk, aimed and fired in the attack. */
export const drawMusket = (canvas, pose, row) => {
  drawMusketInHand(canvas, pose, row === 'attack' ? 'shoot-gun' : row)
}

/** The wooden club in a crewman's front hand, pointing the way the pose aims. */
export const drawClub = (canvas, pose) => {
  drawClubInHand(canvas, pose)
}

// ---------------------------------------------------------------------------
// Hair
// ---------------------------------------------------------------------------

/**
 * A draw function for a hero hair style (scripts/sprites/hair.mjs) on a whole sheet like these.
 * The hair drawer cuts the face back out of the hair by wiping pixels to see-through, which on
 * a hero's own hair sheet lets the body sheet under it show. Here everything is on one canvas, so
 * the hair is drawn on a canvas of its own first and only its pixels are copied over the body.
 */
export const hairOnTop = (style, color) => {
  const drawHair = hairDrawer(style, color)
  return (canvas, pose) => {
    const layer = new Canvas(FRAME, FRAME)
    drawHair(layer, pose)
    layer.pixels.forEach((line, y) => line.forEach((pixel, x) => pixel && canvas.set(x, y, pixel)))
  }
}

// ---------------------------------------------------------------------------
// Hats and faces (all drawn round the head point, the middle of the head; the face is on its right)
// ---------------------------------------------------------------------------

/**
 * A navy shako: a tall flat-topped black cap with a short peak over the eyes, a gold badge on the
 * front, a white band round the bottom and a white plume standing up from the top.
 */
export const shako = (canvas, [hx, hy], { cap, band, badge, plume }) => {
  canvas.polygon([[hx - 8, hy - 4], [hx - 7, hy - 15], [hx + 7, hy - 15], [hx + 8, hy - 4]], cap)
  canvas.rect(hx - 8, hy - 5, hx + 8, hy - 5, band, { edge: false })
  // The peak: a short black visor sticking out over the face.
  canvas.polygon([[hx + 3, hy - 4], [hx + 11, hy - 3], [hx + 11, hy - 2], [hx + 3, hy - 3]], cap, { edge: false })
  canvas.ellipse(hx + 3, hy - 10, 2, 2, badge, { edge: false })
  canvas.ellipse(hx - 2, hy - 17, 1.5, 3, plume, { edge: false })
}

/** A round sailor's cap: a white flat cap with a navy band, sat on the back of the head, and the band's two ribbons at the back. */
export const sailorCap = (canvas, [hx, hy], { cap, band }) => {
  canvas.ellipse(hx - 1, hy - 8, 9.5, 3.5, cap)
  canvas.rect(hx - 8, hy - 7, hx + 6, hy - 5, band)
  canvas.line([hx - 8, hy - 6], [hx - 11, hy - 1], 1, band)
  canvas.line([hx - 7, hy - 5], [hx - 9, hy], 1, band)
}

/** A battered black tricorn with its brim turned up, the gold gone and a notch torn out of one corner. */
export const shabbyTricorn = (canvas, [hx, hy], { hat, patch }) => {
  canvas.polygon([[hx - 12, hy - 8], [hx - 8, hy - 4], [hx + 9, hy - 4], [hx + 12, hy - 9], [hx + 6, hy - 7], [hx + 3, hy - 13], [hx - 3, hy - 14], [hx - 6, hy - 7]], hat)
  // A worn brown band, and a nick torn out of the back corner.
  canvas.rect(hx - 8, hy - 7, hx + 8, hy - 6, patch, { edge: false })
  canvas.dots([[hx - 11, hy - 8], [hx - 12, hy - 8], [hx - 11, hy - 7]], null)
}

/** A red bandana knotted over the head, its two tails hanging down the back. Leaves the face bare. */
export const bandana = (canvas, [hx, hy], cloth) => {
  canvas.polygon([[hx - 9, hy - 1], [hx - 8, hy - 6], [hx - 3, hy - 9], [hx + 4, hy - 9], [hx + 8, hy - 5], [hx + 9, hy - 2], [hx - 2, hy - 3]], cloth)
  canvas.line([hx - 9, hy - 2], [hx - 13, hy + 2], 2, cloth)
  canvas.line([hx - 9, hy - 1], [hx - 11, hy + 4], 1.5, cloth)
  // White spots printed on the cloth.
  canvas.dots([[hx - 4, hy - 6], [hx + 1, hy - 7], [hx + 5, hy - 5]], tint(cloth.base, 0.6))
}

/** A scruffy beard round the jaw and chin, a few hairs of stubble poking up the cheek. */
export const scruffyBeard = (canvas, [hx, hy], hair) => {
  canvas.polygon([[hx + 1, hy + 4], [hx + 8, hy + 4], [hx + 7, hy + 9], [hx + 3, hy + 9]], hair, { edge: false })
  canvas.dots([[hx + 2, hy + 2], [hx + 4, hy + 3], [hx + 8, hy + 3], [hx + 5, hy + 10]], hair.base)
}

/** A thick moustache over the mouth, for a neat navy man. */
export const moustache = (canvas, [hx, hy], hair) => {
  canvas.rect(hx + 4, hy + 3, hx + 8, hy + 4, hair, { edge: false })
}

/** A small gold hoop in the ear (the ear is a little behind the middle of the head). */
export const earring = (canvas, [hx, hy], gold) => {
  canvas.dots([[hx - 2, hy + 5], [hx - 1, hy + 6]], gold.light)
}

// ---------------------------------------------------------------------------
// On the chest
// ---------------------------------------------------------------------------

/**
 * Two white belts crossed over the chest from each shoulder to the other hip (a marine's
 * crossbelts, holding his cartridge box and bayonet), with a brass plate where they cross.
 */
export const crossBelts = (canvas, bob, strap, plate) => {
  canvas.line([19, 22 + bob], [28, 33 + bob], 2, strap)
  canvas.line([28, 22 + bob], [19, 33 + bob], 2, strap)
  canvas.rect(23, 27 + bob, 24, 28 + bob, plate, { edge: false })
}

/** A sailor's square collar: navy cloth over the shoulders with a white stripe, a V at the throat and a knotted neckerchief. */
export const sailorCollar = (canvas, bob, cloth, stripe, scarf) => {
  canvas.polygon([[18, 22 + bob], [29, 22 + bob], [29, 25 + bob], [24, 28 + bob], [18, 25 + bob]], cloth, { edge: false })
  canvas.line([18, 24 + bob], [23, 27 + bob], 1, stripe)
  canvas.line([29, 24 + bob], [25, 27 + bob], 1, stripe)
  canvas.polygon([[23, 27 + bob], [26, 27 + bob], [25, 31 + bob], [24, 31 + bob]], scarf, { edge: false })
}

/** Stripes across a shirt, from top to bottom, with a few dark holes and a frayed hem for a worn one. */
export const stripes = (canvas, bob, stripe, { ragged = false } = {}) => {
  for (const y of [23, 26, 29]) canvas.rect(18, y + bob, 29, y + 1 + bob, stripe, { edge: false })
  if (!ragged) return
  canvas.dots([[21, 25 + bob], [27, 28 + bob]], material('#2a2026').base)
  // A torn, uneven hem.
  canvas.dots([[19, 34 + bob], [22, 34 + bob], [27, 34 + bob]], null)
}

/** A leather bandolier from shoulder to hip, with little wooden powder flasks hanging off it. */
export const bandolier = (canvas, bob, strap, flask) => {
  canvas.line([19, 22 + bob], [28, 32 + bob], 2, strap)
  for (const [x, y] of [[21, 25], [24, 28], [26, 30]]) canvas.rect(x, y + bob, x + 1, y + 2 + bob, flask, { edge: false })
}
