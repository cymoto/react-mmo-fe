import { describe, expect, it } from 'vitest'
import { DEFAULT_CAPTAIN, PISTOL_RANGE, SAILOR_LOADOUT } from '../../../config/boarding'
import { STARTING_STAT_MAX, STARTING_STAT_MIN } from '../../../config/adventurers'
import { maxHp } from '../../../heroes/stats'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { DEFAULT_CAPTAIN_KIND, NAVY_RIFLEMAN_KIND, NAVY_SAILOR_KIND, defaultCaptainId, defaultCaptainUnit, hasDeckSheet, heroCaptainUnit, isDefaultCaptain, navyRiflemanUnit, playgroundCaptainUnit, sailorUnit } from '../deckCrew'
import { troopUnit } from '../../garrison/troops'
import { makeTestUnit } from '../../tests/testUnit'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'

describe('the player’s men on deck', () => {
  it('a sailor fights with a wooden club, on the party’s side, as a navy sailor (drawn from a sheet of its own)', () => {
    const sailor = sailorUnit('sailor-2', { x: 1, y: 3 })
    expect(sailor).toMatchObject({ id: 'sailor-2', name: 'Sailor 2', kind: NAVY_SAILOR_KIND, side: 'party', tile: { x: 1, y: 3 }, weapon: 'wooden-club' })
    expect(sailor.outfit).toEqual({ armor: SAILOR_LOADOUT.outfitArmor, weapon: 'wooden-club' })
    expect(sailor.look).toBeUndefined()
    expect(sailor.hp).toBe(sailor.maxHp)
  })

  it('a navy rifleman is a garrison rifleman (same numbers and id) in the navy’s own kind, so he has a sheet of his own', () => {
    const rifleman = navyRiflemanUnit(2, { x: 2, y: 1 })
    const garrison = troopUnit('rifleman', 1, 'troop-rifleman-2', { x: 2, y: 1 })
    expect(rifleman).toEqual({ ...garrison, kind: NAVY_RIFLEMAN_KIND })
  })

  it('the deck crews on both sides and the default captain have sheets of their own; heroes, the garrison and bandits don’t', () => {
    expect(hasDeckSheet(navyRiflemanUnit(1, { x: 0, y: 0 }))).toBe(true)
    expect(hasDeckSheet(sailorUnit('sailor-1', { x: 0, y: 0 }))).toBe(true)
    expect(hasDeckSheet(defaultCaptainUnit('s1'))).toBe(true)
    expect(hasDeckSheet(makeTestUnit({ side: 'enemy', kind: 'pirate_rifleman', outfit: { armor: 'pirate-gunner-coat', weapon: 'musket' } }))).toBe(true)
    expect(hasDeckSheet(makeTestUnit({ side: 'enemy', kind: 'pirate_deckhand', outfit: { armor: 'pirate-deck-rags', weapon: 'wooden-club' } }))).toBe(true)
    expect(hasDeckSheet(troopUnit('rifleman', 1, 'troop-rifleman-1', { x: 0, y: 0 }))).toBe(false)
    expect(hasDeckSheet(makeTestUnit({ side: 'enemy', kind: 'bandit', outfit: { armor: 'bandit-jerkin', weapon: 'short-sword' } }))).toBe(false)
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

describe('Vairess as a ship’s captain', () => {
  it('fights on deck with her own kit: fists, flying and her Fae talents (n)', () => {
    const unit = heroCaptainUnit(newUniqueAdventurer('vairess'))
    expect(unit).toMatchObject({ uniqueHeroId: 'vairess', attackRange: 1, flies: true })
    expect(unit.talents?.length).toBeGreaterThan(0)
  })
})
