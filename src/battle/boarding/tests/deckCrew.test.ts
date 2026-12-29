import { describe, expect, it } from 'vitest'
import { DEFAULT_CAPTAIN, PISTOL_RANGE, SAILOR_LOADOUT } from '../../../config/boarding'
import { STARTING_STAT_MAX, STARTING_STAT_MIN } from '../../../config/adventurers'
import { maxHp } from '../../../heroes/stats'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { DEFAULT_CAPTAIN_KIND, defaultCaptainId, defaultCaptainUnit, heroCaptainUnit, isDefaultCaptain, playgroundCaptainUnit, sailorUnit } from '../deckCrew'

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

  it('the default captain carries a sword and a pistol, like the Pirate Captain, and wears no armor', () => {
    const captain = defaultCaptainUnit('s1')
    expect(captain).toMatchObject({ id: defaultCaptainId('s1'), name: DEFAULT_CAPTAIN.name, kind: DEFAULT_CAPTAIN_KIND, side: 'party', weapon: 'short-sword' })
    expect(captain.ability).toEqual({ kind: 'pistolAndSword', pistolRange: PISTOL_RANGE, pistolAttack: DEFAULT_CAPTAIN.pistolAttack })
    expect(captain.look).toBeUndefined()
    expect(captain.hp).toBe(maxHp(DEFAULT_CAPTAIN.stats, 1))
    expect(isDefaultCaptain(captain)).toBe(true)
  })

  it('the default captain is weaker than a fresh hero: his stats add up to less than an average roll', () => {
    const statNames = Object.keys(DEFAULT_CAPTAIN.stats) as (keyof typeof DEFAULT_CAPTAIN.stats)[]
    const total = statNames.reduce((sum, stat) => sum + DEFAULT_CAPTAIN.stats[stat], 0)
    const averageHeroTotal = statNames.length * ((STARTING_STAT_MIN + STARTING_STAT_MAX) / 2)
    expect(total).toBeLessThan(averageHeroTotal)
  })

  it('a hero captain is not the default captain', () => {
    expect(isDefaultCaptain(heroCaptainUnit(makeTestAdventurer({ id: 'a4' })))).toBe(false)
  })

  it('the playground’s ships sail with the default captain', () => {
    const captain = playgroundCaptainUnit('captain-p1')
    expect(captain).toMatchObject({ id: 'captain-p1', kind: DEFAULT_CAPTAIN_KIND, name: DEFAULT_CAPTAIN.name })
  })
})
