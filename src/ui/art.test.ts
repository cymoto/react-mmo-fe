import { describe, expect, it } from 'vitest'
import { SPELL_IDS } from '../game/battle/spells'
import { GEAR_IDS } from '../game/gear'
import { gearArt, spellArt } from './art'

/**
 * Every picture in public/art, as site paths like "/art/gear/dagger.svg".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = Object.keys(import.meta.glob('../../public/art/**/*.svg')).map((path) => path.replace('../../public', ''))

// A new item or spell needs a picture too: add it to scripts/draw-gear-art.mjs and run the script.
describe('art', () => {
  it.each(GEAR_IDS)('has a picture for the %s', (id) => {
    expect(PICTURES).toContain(gearArt(id))
  })

  it.each(SPELL_IDS)('has a picture for %s', (id) => {
    expect(PICTURES).toContain(spellArt(id))
  })
})
