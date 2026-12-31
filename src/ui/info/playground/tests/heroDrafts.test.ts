import { describe, expect, it } from 'vitest'
import { heroesOf } from '../../../../battle/setup/playground'
import { newAdventurer } from '../../../../heroes/adventurers'
import { DEFAULT_HERO_LOOK, isHeroLook } from '../../../../heroes/heroLook'
import { MAX_HERO_STAT } from '../../../../config/battlePlayground'
import {
  armorChoices,
  defaultHeroDraft,
  heroLabel,
  madeUpHero,
  MAX_PLAYGROUND_HEROES,
  spellChoices,
  weaponChoices,
  withHeroAdded,
  withHeroRemoved,
  withSpellToggled,
  type HeroDraft,
} from '../heroDrafts'
import { bossChoices, defaultPlaygroundSetup, whyCantPlay } from '../playgroundSetup'

describe('heroes in the battle playground setup', () => {
  it('starts with no heroes and no boss', () => {
    expect(defaultPlaygroundSetup().heroes).toEqual([])
    expect(defaultPlaygroundSetup().boss).toBeNull()
  })

  it('makes up a level 1 hero with every stat at the stat level, the gear and the spells picked', () => {
    const draft: HeroDraft = { weapon: 'oak-staff', armor: 'mage-robe', statLevel: 5, spells: ['firebolt'] }
    const hero = madeUpHero(draft, [])
    expect(hero.id).toBe('hero-1')
    expect(hero.name).toBe('Hero 1')
    expect(hero.level).toBe(1)
    expect(Object.values(hero.stats).every((value) => value === 5)).toBe(true)
    expect(hero.gear).toEqual({ weapon: 'oak-staff', armor: 'mage-robe' })
    expect(hero.spells).toEqual(['firebolt'])
  })

  it('gives each made-up hero a valid look that stays the same for the same number', () => {
    const first = madeUpHero(defaultHeroDraft(), [])
    expect(isHeroLook(first.look)).toBe(true)
    expect(madeUpHero(defaultHeroDraft(), []).look).toEqual(first.look)
  })

  it('keeps the stat level in range and gives each new hero a fresh number', () => {
    const draft = { ...defaultHeroDraft(), statLevel: 99 }
    const first = madeUpHero(draft, [])
    expect(first.stats.strength).toBe(MAX_HERO_STAT)
    const second = madeUpHero(draft, [first])
    expect(second.id).toBe('hero-2')
    // After hero 1 is taken out, the next is still hero 3, so no two ever share an id.
    expect(madeUpHero(draft, [second]).id).toBe('hero-3')
  })

  it('turns a spell on and off in the draft', () => {
    const on = withSpellToggled(defaultHeroDraft(), 'heal')
    expect(on.spells).toEqual(['heal'])
    expect(withSpellToggled(on, 'heal').spells).toEqual([])
  })

  it('adds heroes up to the most allowed, never the same one twice, and removes one by its place', () => {
    let setup = defaultPlaygroundSetup()
    const hired = newAdventurer('a3', 'Mira', { strength: 3, intelligence: 1, agility: 2, wisdom: 1, faith: 1, toughness: 3 }, DEFAULT_HERO_LOOK)
    setup = withHeroAdded(withHeroAdded(setup, hired), hired)
    expect(heroesOf(setup).map((hero) => hero.id)).toEqual(['a3'])
    for (let i = 0; i < 20; i++) setup = withHeroAdded(setup, madeUpHero(defaultHeroDraft(), heroesOf(setup)))
    expect(heroesOf(setup).length).toBe(MAX_PLAYGROUND_HEROES)
    expect(heroesOf(withHeroRemoved(setup, 0))[0].id).not.toBe('a3')
  })

  it('can play with heroes and no troops', () => {
    const setup = { ...defaultPlaygroundSetup(), troops: { rifleman: 0, guard: 0, mortarman: 0, priest: 0, pirate: 0 } }
    expect(whyCantPlay(setup)).toBe('Add at least one troop or hero.')
    expect(whyCantPlay(withHeroAdded(setup, madeUpHero(defaultHeroDraft(), [])))).toBeNull()
  })

  it('lists the weapons, armor, spells and bosses to pick from', () => {
    expect(weaponChoices().some((choice) => choice.id === 'musket' && choice.name === 'Musket')).toBe(true)
    expect(armorChoices().some((choice) => choice.id === 'plate-armor')).toBe(true)
    expect(spellChoices().some((choice) => choice.id === 'heal' && choice.name === 'Heal')).toBe(true)
    expect(bossChoices()).toContain('the Bone Abbot')
  })

  it('describes a picked hero by name and gear', () => {
    const hero = madeUpHero({ ...defaultHeroDraft(), weapon: 'musket', armor: null }, [])
    expect(heroLabel(hero)).toBe('Hero 1 (Musket)')
  })
})
