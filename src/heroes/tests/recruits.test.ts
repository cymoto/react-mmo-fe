// (A recruit is made with newAdventurer, so its fresh start, no points, gear or spells, is checked
// in adventurers.test.ts; its look is rolled by rollHeroLook, checked in heroLook.test.ts and inn.test.ts.)
import { describe, expect, it } from 'vitest'
import { STARTING_STAT_MAX, STARTING_STAT_MIN } from '../../config/adventurers'
import { SeededDice } from '../../core/random'
import { rollRecruit } from '../recruits'
import { STAT_NAMES } from '../stats'

describe('rollRecruit', () => {
  it('makes an adventurer with a name and the given id', () => {
    const recruit = rollRecruit(new SeededDice(1), 'a7', new SeededDice(2))
    expect(recruit.id).toBe('a7')
    expect(recruit.name.length).toBeGreaterThan(0)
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

  it('rolls the same name and stats as before looks were added (the look has its own dice)', () => {
    // Pinned from before heroes had looks: seed 9 always made this recruit, and moved the seed on to this.
    const dice = new SeededDice(9)
    const recruit = rollRecruit(dice, 'a1', new SeededDice(1))
    expect(recruit.name).toBe('Hale')
    expect(recruit.stats).toEqual({ strength: 6, intelligence: 1, agility: 5, wisdom: 5, faith: 5, toughness: 2 })
    expect(dice.seed).toBe(4231026108)
  })
})
