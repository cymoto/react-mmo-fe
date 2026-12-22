import { describe, expect, it } from 'vitest'
import { SPELL_IDS } from '../game/battle/spells'
import { GEAR_IDS } from '../game/gear'
import { BOSS_WEAPON_ART, ENEMIES } from '../config/enemies'
import { enemyArt, enemyWeaponArt, gearArt, spellArt } from './art'

/**
 * Every picture in public/art, as site paths like "/art/gear/dagger.svg".
 * import.meta.glob is a Vite feature that lists files matching a pattern.
 */
const PICTURES = Object.keys(import.meta.glob('../../public/art/**/*.svg')).map((path) => path.replace('../../public', ''))

// A new item or spell needs a picture too: add it to its drawing script in scripts/ and run the script.
describe('art', () => {
  it.each(GEAR_IDS)('has a picture for the %s', (id) => {
    expect(PICTURES).toContain(gearArt(id))
  })

  it.each(SPELL_IDS)('has a picture for %s', (id) => {
    expect(PICTURES).toContain(spellArt(id))
  })

  // A new enemy needs a picture in scripts/draw-enemy-art.mjs, and its weapon one in scripts/draw-weapon-art.mjs.
  it.each([...Object.keys(ENEMIES), 'boss'])('has a picture for the %s enemy, and for its weapon if it has one', (kind) => {
    expect(PICTURES).toContain(enemyArt(kind))
    const weapon = enemyWeaponArt(kind)
    if (weapon) expect(PICTURES).toContain(weapon)
  })

  it('gives the boss its own weapon', () => {
    expect(enemyWeaponArt('boss')).toBe(`/art/${BOSS_WEAPON_ART}.svg`)
  })
})
