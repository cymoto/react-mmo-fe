import { describe, expect, it } from 'vitest'
import { SHIP_KIND_IDS } from '../../../config/port'
import { FACINGS } from '../../../naval/facing'
import { NAVAL_ART, shipKindArt } from '../navalArt'

/**
 * Every picture in public/art/naval, as site paths like "/art/naval/ship-up.svg".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = Object.keys(import.meta.glob('../../../../public/art/naval/**/*.svg')).map((path) => path.replace('../../../../public', ''))

// A new kind of ship in src/config/port.ts needs a plan in scripts/naval/draw-ship-kinds.mjs (then run draw-naval-art.mjs).
describe('naval art', () => {
  const everyKindAndFacing = SHIP_KIND_IDS.flatMap((kind) => FACINGS.map((facing) => [kind, facing] as const))

  it.each(everyKindAndFacing)('has a picture of a %s facing %s', (kind, facing) => {
    expect(PICTURES).toContain(shipKindArt(kind, facing))
  })

  it('has every other naval picture it names (deck, sailors, shots, the beach wall and its cannons)', () => {
    expect(Object.values(NAVAL_ART).filter((file) => !PICTURES.includes(file))).toEqual([])
  })
})
