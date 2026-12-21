import { describe, expect, it } from 'vitest'
import {
  INN_REFRESH_MS,
  RECRUITS_PER_REFRESH,
  recruitPrice,
  refreshInnIfDue,
  rollRecruit,
  STARTING_STAT_MAX,
  STARTING_STAT_MIN,
} from './inn'
import { createNewGame } from './gameState'
import { SeededDice } from './random'
import { STAT_NAMES } from './stats'
import { makeTestAdventurer } from './testAdventurer'

describe('rollRecruit', () => {
  it('makes a level 1 adventurer with a name and the given id', () => {
    const recruit = rollRecruit(new SeededDice(1), 'a7')
    expect(recruit.id).toBe('a7')
    expect(recruit.name.length).toBeGreaterThan(0)
    expect(recruit.level).toBe(1)
    expect(recruit.experience).toBe(0)
  })

  it('rolls every starting stat between the lowest and highest allowed', () => {
    const dice = new SeededDice(5)
    for (let i = 0; i < 50; i++) {
      const recruit = rollRecruit(dice, `a${i}`)
      for (const stat of STAT_NAMES) {
        expect(recruit.stats[stat]).toBeGreaterThanOrEqual(STARTING_STAT_MIN)
        expect(recruit.stats[stat]).toBeLessThanOrEqual(STARTING_STAT_MAX)
      }
    }
  })

  it('rolls the same recruit from the same seed', () => {
    expect(rollRecruit(new SeededDice(9), 'a1')).toEqual(rollRecruit(new SeededDice(9), 'a1'))
  })
})

describe('recruitPrice', () => {
  it('is 50 copper for each stat point', () => {
    // makeTestAdventurer has 1 in all seven stats: 7 points.
    expect(recruitPrice(createNewGame(0), makeTestAdventurer())).toBe(350)
  })

  it('costs more for a better recruit', () => {
    const better = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 6 } })
    expect(recruitPrice(createNewGame(0), better)).toBeGreaterThan(recruitPrice(createNewGame(0), makeTestAdventurer()))
  })

  it('takes the roster’s Charisma discount off', () => {
    const charmer = makeTestAdventurer({ id: 'a2', stats: { ...makeTestAdventurer().stats, charisma: 10 } })
    const game = { ...createNewGame(0), adventurers: [charmer] }
    expect(recruitPrice(game, makeTestAdventurer())).toBe(315)
  })
})

describe('refreshInnIfDue', () => {
  it('rolls a new list of recruits when the refresh time has come', () => {
    const game = createNewGame(1_000)
    const after = refreshInnIfDue(game, 1_000)
    expect(after.recruits).toHaveLength(RECRUITS_PER_REFRESH)
    expect(after.recruitsRefreshAt).toBe(1_000 + INN_REFRESH_MS)
  })

  it('gives every recruit its own id and moves the id counter on', () => {
    const after = refreshInnIfDue(createNewGame(1_000), 1_000)
    const ids = after.recruits.map((recruit) => recruit.id)
    expect(new Set(ids).size).toBe(RECRUITS_PER_REFRESH)
    expect(after.nextAdventurerNumber).toBe(1 + RECRUITS_PER_REFRESH)
  })

  it('moves the seed on, so the next list is different', () => {
    const game = createNewGame(1_000)
    const first = refreshInnIfDue(game, 1_000)
    const second = refreshInnIfDue(first, first.recruitsRefreshAt)
    expect(second.seed).not.toBe(first.seed)
    expect(second.recruits.map((r) => r.stats)).not.toEqual(first.recruits.map((r) => r.stats))
  })

  it('changes nothing before the refresh time', () => {
    const first = refreshInnIfDue(createNewGame(1_000), 1_000)
    expect(refreshInnIfDue(first, first.recruitsRefreshAt - 1)).toBe(first)
  })
})
