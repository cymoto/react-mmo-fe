import { describe, expect, it } from 'vitest'
import { PLAYGROUND_CAPTAIN_LOADOUT, SAILOR_LOADOUT } from '../../../config/boarding'
import { maxHp } from '../../../heroes/stats'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { heroCaptainUnit, playgroundCaptainUnit, sailorUnit } from '../deckCrew'

describe('the player’s men on deck', () => {
  it('a sailor fights with a wooden club, drawn in its outfit, on the party’s side', () => {
    const sailor = sailorUnit('sailor-2', { x: 1, y: 3 })
    expect(sailor).toMatchObject({ id: 'sailor-2', name: 'Sailor 2', kind: 'sailor', side: 'party', tile: { x: 1, y: 3 }, weapon: 'wooden-club' })
    expect(sailor.outfit).toEqual({ armor: SAILOR_LOADOUT.outfitArmor, weapon: 'wooden-club' })
    expect(sailor.look).toBeUndefined()
    expect(sailor.hp).toBe(sailor.maxHp)
  })

  it('a hero captain is the hero’s own battle unit at full HP (their id, look and gear)', () => {
    const hero = makeTestAdventurer({ id: 'a4', name: 'Vela', stats: { strength: 4, intelligence: 1, agility: 2, wisdom: 1, faith: 1, toughness: 3 }, gear: { weapon: 'short-sword', armor: null } })
    const captain = heroCaptainUnit(hero)
    expect(captain).toMatchObject({ id: 'a4', name: 'Vela', side: 'party', weapon: 'short-sword', look: hero.look })
    expect(captain.hp).toBe(maxHp(hero.stats, hero.level))
  })

  it('the playground’s stand-in captain wears chain mail and carries a short sword', () => {
    const captain = playgroundCaptainUnit('captain-p1')
    expect(captain).toMatchObject({ id: 'captain-p1', name: PLAYGROUND_CAPTAIN_LOADOUT.name, side: 'party', weapon: 'short-sword' })
    expect(captain.outfit).toEqual({ armor: 'chain-mail', weapon: 'short-sword' })
  })
})
