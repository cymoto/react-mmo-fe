/**
 * A pirate rifleman (boarding battles): the pirates' gunner, rougher than your marines and
 * dressed to match the Pirate Captain (n: "the pirates' riflemen and crew in a rougher look
 * matching the Pirate Captain"). A tanned, scruffy-bearded man with a red bandana under a
 * battered black tricorn, a faded crimson coat with tarnished brass buttons, a leather bandolier
 * hung with powder flasks, patched dark trousers and worn brown boots, and a musket with a bayonet.
 * His attack raises the musket to the shoulder, aims and fires (a flash), like a hero's shoot-gun row.
 *
 * Like every enemy file: `id`, `rows` (idle, attack, and a walk so he strides across the deck on
 * the pirates' turn) and `draw(canvas, pose, row)`, drawn facing right (the sheet is mirrored to face left).
 */
import { heroBodyDrawer } from '../body.mjs'
import { material } from '../frame.mjs'
import { look } from '../armor/parts/layers.mjs'
import { belt, drawSuit } from '../armor/parts/outfits.mjs'
import { RIFLEMAN_ROWS, bandana, bandolier, drawMusket, earring, scruffyBeard, shabbyTricorn } from './parts/deck-crew.mjs'

export const id = 'pirate_rifleman'

const body = heroBodyDrawer('male', 'tan')

/** The coat: a faded crimson, its brass gone dull. */
const COAT = look('#7a2430', '#a8893e')
const TROUSERS = material('#2e2a2c')
const BOOTS = material('#3a2a20')
const STRAP = material('#5a3a22')
const FLASK = material('#8a6038')
const BEARD = material('#22180f')
const RED = material('#a3242f')
const HAT = { hat: material('#1b1b22'), patch: material('#4a3424') }

export const rows = RIFLEMAN_ROWS

export const draw = (canvas, pose, row) => {
  body(canvas, pose)
  drawSuit(canvas, pose, COAT, {
    // The coat leaves the face bare: a bandana, beard and hat go on instead of a hood.
    headCover: false,
    openHead: (c, at) => {
      bandana(c, at, RED)
      scruffyBeard(c, at, BEARD)
      earring(c, at, COAT.trim)
      shabbyTricorn(c, at, HAT)
    },
    chestDetails: (c, p) => coatFront(c, p.bob),
    legs: TROUSERS,
    boots: BOOTS,
    gloves: material('#d9a577'),
  })
  drawMusket(canvas, pose, row)
}

/** Dull brass buttons (one missing), the bandolier with its flasks, and a cracked leather belt. */
const coatFront = (canvas, bob) => {
  canvas.dots([[22, 24 + bob], [22, 30 + bob]], COAT.trim.light)
  bandolier(canvas, bob, STRAP, FLASK)
  belt(canvas, bob, STRAP, COAT.trim)
}
