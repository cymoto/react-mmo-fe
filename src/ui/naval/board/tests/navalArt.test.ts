import { describe, expect, it } from 'vitest'
import { SHIP_KIND_IDS } from '../../../../config/port'
import { FACINGS } from '../../../../naval/facing'
import { DEFAULT_SHIP_KIND } from '../../../../config/naval'
import { makeShip } from '../../../../naval/ships'
import { NAVAL_ART, shipKindArt, shipPicture } from '../navalArt'

/**
 * Every picture in public/art/naval, as site paths like "/art/naval/ship-up.svg".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = Object.keys(import.meta.glob('../../../../../public/art/naval/**/*.svg')).map((path) => path.replace('../../../../../public', ''))

// A new kind of ship in src/config/port.ts needs a plan in scripts/naval/draw-ship-kinds.mjs (then run draw-naval-art.mjs).
describe('naval art', () => {
  it('has a picture of every ship kind facing every way', () => {
    const everyKindAndFacing = SHIP_KIND_IDS.flatMap((kind) => FACINGS.map((facing) => shipKindArt(kind, facing)))
    expect(everyKindAndFacing.filter((file) => !PICTURES.includes(file))).toEqual([])
  })

  it('has every other naval picture it names (deck, sailors, shots, the beach wall and its cannons)', () => {
    expect(Object.values(NAVAL_ART).filter((file) => !PICTURES.includes(file))).toEqual([])
  })
})

describe('a ship’s picture on the board', () => {
  it('is its kind’s picture for the way it faces', () => {
    const ship = makeShip({ id: 'a', kind: 'raider', side: 'enemy', tile: { x: 0, y: 0 }, facing: 'left', crew: 1, riflemen: 0 })
    expect(shipPicture(ship)).toBe('/art/naval/ships/raider-left.svg')
  })

  it('is the side’s default kind’s picture for a ship with no kind (an old save)', () => {
    const ship = { ...makeShip({ id: 'b', side: 'player', tile: { x: 0, y: 0 }, facing: 'up', crew: 1, riflemen: 0 }), kind: undefined }
    expect(shipPicture(ship)).toBe(shipKindArt(DEFAULT_SHIP_KIND.player, 'up'))
  })
})
