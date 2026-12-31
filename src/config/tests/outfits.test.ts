/**
 * Looks only enemies and troops wear: the bandits' armor (banditArmor.ts) and the
 * troops' outfits (troopOutfits.ts). Neither is ever sold or worn by a player.
 */
import { describe, expect, it } from 'vitest'
import { ENEMIES } from '../enemies'
import { BANDIT_ARMOR, BANDIT_ARMOR_IDS, isBanditArmor } from '../banditArmor'
import { isTroopOutfit, TROOP_OUTFIT_IDS, TROOP_OUTFITS } from '../troopOutfits'
import { TROOP_KINDS } from '../troops'
import { TROOP_LOADOUTS } from '../troopStats'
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

  it('every bandit armor has a name, and none is sold or can be equipped (none of it is in the gear list)', () => {
    for (const id of BANDIT_ARMOR_IDS) {
      expect(BANDIT_ARMOR[id].name.length).toBeGreaterThan(0)
      expect(GEAR_IDS as string[]).not.toContain(id)
    }
  })

  it('isBanditArmor is false for player armor and anything else', () => {
    expect(isBanditArmor('combat-suit')).toBe(false)
    expect(isBanditArmor('leather-armor')).toBe(false)
    expect(isBanditArmor('nonsense')).toBe(false)
  })
})

// n: "Add a pirate mercenary garrison guard type it's a buff shirtless guy who uses big hammer".
// The pirate's look is an outfit only troops wear, so it's kept out of the armory like the bandits' armor.
describe('troop outfits', () => {
  it('every one has a name and is never sold or worn by players (none of it is in the gear list), and is no bandit armor', () => {
    for (const id of TROOP_OUTFIT_IDS) {
      expect(TROOP_OUTFITS[id].name.length).toBeGreaterThan(0)
      expect(GEAR_IDS as string[]).not.toContain(id)
      expect(isBanditArmor(id)).toBe(false)
    }
  })

  it('isTroopOutfit knows the pirate’s garb, and is false for player armor, bandit armor and anything else', () => {
    expect(isTroopOutfit('pirate-garb')).toBe(true)
    expect(isTroopOutfit('chain-mail')).toBe(false)
    expect(isTroopOutfit('bandit-jerkin')).toBe(false)
    expect(isTroopOutfit('nonsense')).toBe(false)
  })

  it('every troop outfit is worn by some troop', () => {
    const worn = TROOP_KINDS.map((kind) => TROOP_LOADOUTS[kind].armor as string)
    for (const id of TROOP_OUTFIT_IDS) expect(worn).toContain(id)
  })
})
