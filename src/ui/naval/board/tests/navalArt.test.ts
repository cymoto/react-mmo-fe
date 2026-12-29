import { describe, expect, it } from 'vitest'
import { SHIP_KIND_IDS } from '../../../../config/port'
import { DEFAULT_SHIP_KIND } from '../../../../config/naval'
import { makeShip } from '../../../../naval/ships'
import { NAVAL_ART, shipKindArt, shipPicture } from '../navalArt'

/**
 * Every picture in public/art/naval, as site paths like "/art/naval/ships/escort-side.svg".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = Object.keys(import.meta.glob('../../../../../public/art/naval/**/*.svg')).map((path) => path.replace('../../../../../public', ''))

// A new kind of ship in src/config/port.ts needs a plan in scripts/naval/draw-ship-kinds.mjs (then run draw-naval-art.mjs).
describe('naval art', () => {
  it('has a side-on picture of every ship kind (drawn sailing right)', () => {
    expect(SHIP_KIND_IDS.map(shipKindArt).filter((file) => !PICTURES.includes(file))).toEqual([])
  })

  it('has every other naval picture it names (deck, sailors, shots, the beach wall and its cannons)', () => {
    expect(Object.values(NAVAL_ART).filter((file) => !PICTURES.includes(file))).toEqual([])
  })
})

describe('a ship’s picture on the board', () => {
  const raider = (shownSide: 'left' | 'right') =>
    makeShip({ id: 'a', kind: 'raider', side: 'enemy', tile: { x: 0, y: 0 }, facing: 'up', shownSide, crew: 1, riflemen: 0 })

  it('is its kind’s side-on picture, mirrored when it shows its left side', () => {
    expect(shipPicture(raider('left'))).toEqual({ src: '/art/naval/ships/raider-side.svg', mirrored: true })
  })

  it('is not mirrored when it shows its right side (the way the picture is drawn)', () => {
    expect(shipPicture(raider('right'))).toEqual({ src: '/art/naval/ships/raider-side.svg', mirrored: false })
  })

  it('is the side’s default kind’s picture for a ship with no kind (an old save)', () => {
    const ship = { ...makeShip({ id: 'b', side: 'player', tile: { x: 0, y: 0 }, facing: 'up', crew: 1, riflemen: 0 }), kind: undefined }
    expect(shipPicture(ship)).toEqual({ src: shipKindArt(DEFAULT_SHIP_KIND.player), mirrored: false })
  })

  it('is the wall cannon’s own picture, never mirrored', () => {
    const cannon = makeShip({ id: 'w', kind: 'wall-cannon', side: 'player', tile: { x: 0, y: 0 }, facing: 'left', crew: 0, riflemen: 0 })
    expect(shipPicture(cannon)).toEqual({ src: NAVAL_ART.wallCannon, mirrored: false })
  })
})
