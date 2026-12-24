import { describe, expect, it } from 'vitest'
import { ENEMIES } from '../enemies'
import { BANDIT_ARMOR, BANDIT_ARMOR_IDS, isBanditArmor } from '../banditArmor'
import { GEAR_IDS } from '../../gear/gear'

/** Every enemy kind drawn in an outfit (the bandits), with that outfit's armor. */
const OUTFITTED = Object.entries(ENEMIES).filter(([, stats]) => stats.outfit)

// n: "make different armor for the bandits they should never use player armor its too confusing".
describe('bandit armor', () => {
  it('there are bandits drawn in outfits', () => {
    expect(OUTFITTED.length).toBeGreaterThan(0)
  })

  it.each(OUTFITTED)('the %s wears bandit armor, never armor a player can own', (_kind, stats) => {
    const armor = stats.outfit!.armor!
    expect(isBanditArmor(armor)).toBe(true)
    expect(GEAR_IDS as string[]).not.toContain(armor)
  })

  it('each bandit kind wears its own armor', () => {
    const worn = OUTFITTED.map(([, stats]) => stats.outfit!.armor)
    expect(new Set(worn).size).toBe(worn.length)
  })

  it('no bandit armor is sold or can be equipped (none of it is in the gear list)', () => {
    for (const id of BANDIT_ARMOR_IDS) expect(GEAR_IDS as string[]).not.toContain(id)
  })

  it('every bandit armor has a name', () => {
    for (const id of BANDIT_ARMOR_IDS) expect(BANDIT_ARMOR[id].name.length).toBeGreaterThan(0)
  })

  it('isBanditArmor is false for player armor and anything else', () => {
    expect(isBanditArmor('combat-suit')).toBe(false)
    expect(isBanditArmor('leather-armor')).toBe(false)
    expect(isBanditArmor('nonsense')).toBe(false)
  })
})
