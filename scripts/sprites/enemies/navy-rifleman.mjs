/**
 * Your ship's rifleman (boarding battles): a marine in the default captain's navy colours
 * (n: "your riflemen and crew in the default captain's white and blue navy colours, riflemen in
 * coats with crossbelts"). A clean-shaven man with short brown hair under a tall black shako
 * with a gold badge and a white plume, a navy blue coat with white cuffs and collar, two white
 * belts crossed over the chest with a brass plate, white breeches and black boots, and a musket
 * with a bayonet.
 * His attack raises the musket to the shoulder, aims and fires (a flash), like a hero's shoot-gun row.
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
import { RIFLEMAN_ROWS, crossBelts, drawMusket, hairOnTop, shako } from './parts/deck-crew.mjs'

export const id = 'navy_rifleman'

const body = heroBodyDrawer('male', 'pale')
const hair = hairOnTop('short', 'brown')

/** The coat: the default captain's navy blue, trimmed in white. */
const COAT = look('#1f3f8a', '#eef2f7')
const WHITE = material('#eef2f7')
const BOOTS = material('#1d1a1a')
const BRASS = material('#e2b848')
const HAT = { cap: material('#16161c'), band: WHITE, badge: BRASS, plume: WHITE }

export const rows = RIFLEMAN_ROWS

export const draw = (canvas, pose, row) => {
  body(canvas, pose)
  hair(canvas, pose)
  drawSuit(canvas, pose, COAT, {
    // The coat leaves the face bare: the shako goes on instead of a hood.
    headCover: false,
    openHead: (c, at) => shako(c, at, HAT),
    chestDetails: (c, p) => crossBelts(c, p.bob, WHITE, BRASS),
    legs: WHITE,
    boots: BOOTS,
    gloves: material('#f6dcc8'),
    pads: COAT.trim,
  })
  drawMusket(canvas, pose, row)
}
