import { describe, expect, it } from 'vitest'
import { isTroopOutfit, TROOP_OUTFIT_IDS, TROOP_OUTFITS } from '../troopOutfits'
import { isBanditArmor } from '../banditArmor'
import { GEAR_IDS } from '../../gear/gear'
import { TROOP_KINDS } from '../troops'
import { TROOP_LOADOUTS } from '../troopStats'

// n: "Add a pirate mercenary garrison guard type it's a buff shirtless guy who uses big hammer".
// The pirate's look is an outfit only troops wear, so it's kept out of the armory like the bandits' armor.
describe('troop outfits', () => {
  it('has the pirate’s garb', () => {
    expect(TROOP_OUTFIT_IDS).toContain('pirate-garb')
    expect(TROOP_OUTFITS['pirate-garb'].name.length).toBeGreaterThan(0)
  })

  it('is never sold or worn by players (none of it is in the gear list), and is no bandit armor', () => {
    for (const id of TROOP_OUTFIT_IDS) {
      expect(GEAR_IDS as string[]).not.toContain(id)
      expect(isBanditArmor(id)).toBe(false)
    }
  })

  it('isTroopOutfit is false for player armor, bandit armor and anything else', () => {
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
