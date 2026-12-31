/**
 * Unique heroes in the battle playground (see uniqueHeroPicks.ts): n can add Noelani (or any
 * unique hero) as an ally at a gear level 1 to 5, and her unit fights just as in a real battle.
 */
import { describe, expect, it } from 'vitest'
import { createPlaygroundBattle, runPlaygroundCommand, type PlaygroundMap, type PlaygroundSetup } from '../../../../battle/setup/playground'
import { findUnit, replaceUnit, type Battle } from '../../../../battle/battleState'
import { noTroops } from '../../../../config/troops'
import { UNIQUE_HERO_IDS, UNIQUE_HEROES } from '../../../../config/uniqueHeroes'
import { shootPistolAt } from '../../../../battle/turns/playerTurn'
import { shotsLeft } from '../../../../uniqueHeroes/combat/twinPistols'
import { canDash } from '../../../../uniqueHeroes/combat/dash'
import { heroLabel, withHeroAdded } from '../heroDrafts'
import { defaultPlaygroundSetup } from '../playgroundSetup'
import { playgroundUniqueHero, topPlaygroundGearLevel, uniqueHeroChoices } from '../uniqueHeroPicks'
import { NOELANI_PISTOLS } from '../../../../uniqueHeroes/tests/heroKits'

const NOELANI = UNIQUE_HEROES.noelani

/** A playground setup with only these heroes on your side (no troops) against two bandits. */
const setupWith = (map: PlaygroundMap, gearLevel = 1): PlaygroundSetup => ({
  ...defaultPlaygroundSetup(),
  map,
  troops: noTroops(),
  enemies: ['bandit', 'bandit'],
  heroes: [playgroundUniqueHero('noelani', gearLevel)],
})

/** Noelani's battle unit in a fresh playground battle. */
const noelaniUnit = (battle: Battle) => findUnit(battle, 'noelani')!

describe('picking a unique hero for the playground', () => {
  it('offers every unique hero by id and name', () => {
    expect(uniqueHeroChoices()).toEqual(UNIQUE_HERO_IDS.map((id) => ({ id, name: UNIQUE_HEROES[id].name })))
    expect(uniqueHeroChoices()).toContainEqual({ id: 'noelani', name: 'Noelani' })
  })

  it('her gear goes from level 1 to her top level (5 for Noelani)', () => {
    expect(topPlaygroundGearLevel('noelani')).toBe(NOELANI.gearLevels.length)
  })

  it('makes her as a recruited Noelani would be: her id, name, config stats and marker, at the gear level picked', () => {
    const hero = playgroundUniqueHero('noelani', 3)
    expect(hero).toMatchObject({ id: 'noelani', name: 'Noelani', uniqueHeroId: 'noelani', uniqueGearLevel: 3, level: 1 })
    expect(hero.stats).toEqual(NOELANI.stats)
    expect(hero.gear).toMatchObject({ weapon: null, armor: null })
  })

  it('keeps the gear level from 1 to the top', () => {
    expect(playgroundUniqueHero('noelani', 0).uniqueGearLevel).toBe(1)
    expect(playgroundUniqueHero('noelani', 99).uniqueGearLevel).toBe(NOELANI.gearLevels.length)
  })

  it('adds her once only', () => {
    const once = withHeroAdded(defaultPlaygroundSetup(), playgroundUniqueHero('noelani', 1))
    expect(withHeroAdded(once, playgroundUniqueHero('noelani', 4))).toBe(once)
  })

  it('shows her in the picked list with her pistols and gear level', () => {
    expect(heroLabel(playgroundUniqueHero('noelani', 2))).toBe('Noelani (Twin pistols, gear level 2)')
  })
})

describe('Noelani in a playground battle', () => {
  for (const map of ['ambush', 'defense', 'quest'] as const) {
    it(`fights on the ${map} map with her twin pistols, gunpowder and Dash`, () => {
      const { battle } = createPlaygroundBattle(setupWith(map), 5)
      const unit = noelaniUnit(battle)
      expect(unit).toMatchObject({ side: 'party', uniqueHeroId: 'noelani', weapon: null, attackRange: NOELANI_PISTOLS.range })
      expect(unit.ammo).toEqual({ kind: 'gunpowder', perAttack: NOELANI_PISTOLS.gunpowderPerShot })
      expect(shotsLeft(unit)).toBe(NOELANI_PISTOLS.shotsPerTurn)
      // The playground's party brings gunpowder for her shots.
      expect(battle.supplies.gunpowder).toBeGreaterThanOrEqual(NOELANI_PISTOLS.shotsPerTurn * NOELANI_PISTOLS.gunpowderPerShot)
      expect(battle.result).toBe('fighting')
    })
  }

  it('a higher gear level gives her more attack and defense, by the config', () => {
    const low = noelaniUnit(createPlaygroundBattle(setupWith('quest', 1), 5).battle)
    const high = noelaniUnit(createPlaygroundBattle(setupWith('quest', 5), 5).battle)
    expect(high.attack - low.attack).toBe(NOELANI.gearLevels[4].attack - NOELANI.gearLevels[0].attack)
    expect(high.defense - low.defense).toBe(NOELANI.gearLevels[4].defense - NOELANI.gearLevels[0].defense)
  })

  it('fires both shots in one turn, each using gunpowder, and can still Dash', () => {
    const playground = createPlaygroundBattle(setupWith('quest'), 5)
    const her = noelaniUnit(playground.battle)
    // Put the first bandit two tiles in front of her, tough enough to take both shots.
    const bandit = playground.battle.units.find((unit) => unit.side === 'enemy')!
    const near = { ...bandit, hp: 999, maxHp: 999, tile: { x: her.tile.x + 2, y: her.tile.y } }
    const start = { ...playground, battle: replaceUnit(playground.battle, near) }
    const shoot = (battle: Battle, dice: Parameters<typeof shootPistolAt>[3]) => shootPistolAt(battle, 'noelani', bandit.id, dice)
    const twice = runPlaygroundCommand(runPlaygroundCommand(start, shoot), shoot)
    expect(shotsLeft(noelaniUnit(twice.battle))).toBe(0)
    expect(twice.battle.supplies.gunpowder).toBe(start.battle.supplies.gunpowder - 2 * NOELANI_PISTOLS.gunpowderPerShot)
    expect(canDash(twice.battle, noelaniUnit(twice.battle))).toBe(true)
  })
})

describe('Vairess in a playground battle', () => {
  const vairessSetup = (): PlaygroundSetup => ({ ...setupWith('quest'), heroes: [playgroundUniqueHero('vairess', 2)] })

  it('shows her in the picked list with her gauntlets and gear level', () => {
    expect(heroLabel(playgroundUniqueHero('vairess', 2))).toBe('Vairess (Fae gauntlets, gear level 2)')
  })

  it('fights with her fists, flies and has her Fae talents', () => {
    const unit = findUnit(createPlaygroundBattle(vairessSetup(), 5).battle, 'vairess')!
    expect(unit).toMatchObject({ side: 'party', uniqueHeroId: 'vairess', weapon: null, attackRange: 1, ammo: null, flies: true })
    expect(unit.talents).toEqual(UNIQUE_HEROES.vairess.talents)
  })
})
