import { describe, expect, it } from 'vitest'
import { STARTING_STAT_MAX, STARTING_STAT_MIN } from '../../config/adventurers'
import { SeededDice } from '../../core/random'
import { isHeroLook } from '../heroLook'
import { rollRecruit } from '../recruits'
import { STAT_NAMES } from '../stats'

describe('rollRecruit', () => {
  it('makes a level 1 adventurer with a name and the given id', () => {
    const recruit = rollRecruit(new SeededDice(1), 'a7', new SeededDice(2))
    expect(recruit.id).toBe('a7')
    expect(recruit.name.length).toBeGreaterThan(0)
    expect(recruit.level).toBe(1)
    expect(recruit.experience).toBe(0)
  })

  it('rolls every starting stat between the lowest and highest allowed', () => {
    const dice = new SeededDice(5)
    for (let i = 0; i < 50; i++) {
      const recruit = rollRecruit(dice, `a${i}`, dice)
      for (const stat of STAT_NAMES) {
        expect(recruit.stats[stat]).toBeGreaterThanOrEqual(STARTING_STAT_MIN)
        expect(recruit.stats[stat]).toBeLessThanOrEqual(STARTING_STAT_MAX)
      }
    }
  })

  it('starts with nothing yet: no points, gear, deity or spells, and starting stats that match their stats', () => {
    const recruit = rollRecruit(new SeededDice(3), 'a1', new SeededDice(4))
    expect(recruit).toMatchObject({ skillPoints: 0, attributePoints: 0, blessingsBought: 0, deity: null, spells: [] })
    expect(recruit.gear).toEqual({ weapon: null, armor: null, amulet: null })
    expect(recruit.startingStats).toEqual(recruit.stats)
  })

  it('rolls the same recruit from the same seed', () => {
    expect(rollRecruit(new SeededDice(9), 'a1', new SeededDice(9))).toEqual(rollRecruit(new SeededDice(9), 'a1', new SeededDice(9)))
  })

  it('rolls the same name and stats as before looks were added (the look has its own dice)', () => {
    // Pinned from before heroes had looks: seed 9 always made this recruit, and moved the seed on to this.
    const dice = new SeededDice(9)
    const recruit = rollRecruit(dice, 'a1', new SeededDice(1))
    expect(recruit.name).toBe('Hale')
    expect(recruit.stats).toEqual({ strength: 6, intelligence: 1, agility: 5, wisdom: 5, faith: 5, toughness: 2 })
    expect(dice.seed).toBe(4231026108)
  })

  it('gives every recruit a valid look, and the same seed the same look', () => {
    const dice = new SeededDice(11)
    for (let i = 0; i < 30; i++) expect(isHeroLook(rollRecruit(dice, `a${i}`, dice).look)).toBe(true)
    expect(rollRecruit(new SeededDice(9), 'a1', new SeededDice(9)).look).toEqual(rollRecruit(new SeededDice(9), 'a1', new SeededDice(9)).look)
  })
})
