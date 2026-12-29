/**
 * A pirate deckhand (boarding battles): one of the pirates' crew, rougher than your sailors and
 * dressed to match the Pirate Captain (n: "the pirates' riflemen and crew in a rougher look
 * matching the Pirate Captain"). A tanned, black-bearded man with a red bandana and a gold
 * earring, a torn red and white striped shirt with the sleeves ripped off (bare arms), a red
 * sash, patched grey trousers and worn shoes, and a wooden club (the crew fight only with clubs, n).
 * His attack swings the club up and brings it down, like a hero's swing row.
 *
 * Like every enemy file: `id`, `rows` (idle, attack, and a walk so he strides across the deck on
 * the pirates' turn) and `draw(canvas, pose, row)`, drawn facing right (the sheet is mirrored to face left).
 */
import { heroBodyDrawer } from '../body.mjs'
import { material } from '../frame.mjs'
import { look } from '../armor/parts/layers.mjs'
import { belt, drawSuit } from '../armor/parts/outfits.mjs'
import { CLUB_ROWS, bandana, drawClub, earring, scruffyBeard, stripes } from './parts/deck-crew.mjs'

export const id = 'pirate_deckhand'

const body = heroBodyDrawer('male', 'tan')

/** The shirt: grubby white with faded red stripes. */
const SHIRT = look('#ddd4c0', '#a3242f')
const ARMS = material('#d9a577')
const TROUSERS = material('#6a6a72')
const PATCH = material('#4a4a52')
const SHOES = material('#4a3424')
const SASH = material('#8e1f33')
const BEARD = material('#22180f')
const GOLD = material('#e2b848')

export const rows = CLUB_ROWS

export const draw = (canvas, pose) => {
  body(canvas, pose)
  drawSuit(canvas, pose, SHIRT, {
    // The shirt leaves the face bare: a bandana, beard and earring go on instead of a hood.
    headCover: false,
    openHead: (c, at) => {
      bandana(c, at, SASH)
      scruffyBeard(c, at, BEARD)
      earring(c, at, GOLD)
    },
    chestDetails: (c, p) => {
      stripes(c, p.bob, SHIRT.trim, { ragged: true })
      belt(c, p.bob, SASH, SASH)
    },
    sleeves: ARMS,
    legs: TROUSERS,
    boots: SHOES,
    gloves: ARMS,
  })
  patchKnee(canvas, pose)
}

/** A square patch sewn over the front knee, and then the club in the front hand. */
const patchKnee = (canvas, pose) => {
  const knee = [Math.round((26 + pose.feet[0][0]) / 2), Math.round((34 + pose.bob + pose.feet[0][1]) / 2)]
  canvas.rect(knee[0] - 1, knee[1] - 1, knee[0] + 1, knee[1] + 1, PATCH, { edge: false })
  drawClub(canvas, pose)
}
