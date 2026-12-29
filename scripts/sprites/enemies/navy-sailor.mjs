/**
 * Your ship's sailor (boarding battles): one of the crew, in the default captain's navy colours
 * (n: "crew in sailor shirts"). A tanned man with short black hair and a moustache, a white
 * round sailor's cap with a navy band and ribbons, a white sailor shirt with a navy square collar,
 * a neckerchief and navy cuffs, navy trousers and black shoes, and a wooden club (the crew fight
 * only with clubs, n). His attack swings the club up and brings it down, like a hero's swing row.
 *
 * He fights on the player's side, but like the default captain he's one whole sheet, so his file
 * sits with the enemies' and is drawn facing right here, then mirrored to face left like theirs
 * (the board flips him back to face the way he's going, see src/sprites/unitSprites.ts).
 * Like every enemy file: `id`, `rows` (idle, attack, and a walk) and `draw(canvas, pose, row)`.
 */
import { heroBodyDrawer } from '../body.mjs'
import { material } from '../frame.mjs'
import { look } from '../armor/parts/layers.mjs'
import { drawSuit } from '../armor/parts/outfits.mjs'
import { CLUB_ROWS, drawClub, hairOnTop, moustache, sailorCap, sailorCollar } from './parts/deck-crew.mjs'

export const id = 'navy_sailor'

const body = heroBodyDrawer('male', 'tan')
const hair = hairOnTop('short', 'black')

/** The shirt: white, with navy cuffs. */
const SHIRT = look('#eef2f7', '#1f3f8a')
const NAVY = material('#1f3f8a')
const TROUSERS = material('#23305e')
const SCARF = material('#16161c')
const SHOES = material('#1d1a1a')
const MOUSTACHE = material('#2a2630')

export const rows = CLUB_ROWS

export const draw = (canvas, pose) => {
  body(canvas, pose)
  hair(canvas, pose)
  drawSuit(canvas, pose, SHIRT, {
    // The shirt leaves the face bare: the cap goes on instead of a hood.
    headCover: false,
    openHead: (c, at) => {
      moustache(c, at, MOUSTACHE)
      sailorCap(c, at, { cap: SHIRT.main, band: NAVY })
    },
    chestDetails: (c, p) => sailorCollar(c, p.bob, NAVY, SHIRT.main, SCARF),
    legs: TROUSERS,
    boots: SHOES,
    gloves: material('#d9a577'),
  })
  drawClub(canvas, pose)
}
