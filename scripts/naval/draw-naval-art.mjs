/**
 * Draws all the naval battle art into public/art/naval/.
 * Run it with:  node scripts/naval/draw-naval-art.mjs
 * (See README.md in this folder for what each picture is and its size.)
 */
import { drawShips } from './draw-ships.mjs'
import { drawShipKinds } from './draw-ship-kinds.mjs'
import { drawPortPieces } from './draw-port-pieces.mjs'
import { drawDeck } from './draw-deck.mjs'
import { drawSailors } from './draw-sailors.mjs'
import { drawEffects } from './draw-effects.mjs'

drawShips()
drawShipKinds()
drawPortPieces()
drawDeck()
drawSailors()
drawEffects()
