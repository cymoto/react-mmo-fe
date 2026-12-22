import { describe, expect, it } from 'vitest'
import {
  INN_REFRESH_MS,
  isRosterFull,
  RECRUITS_PER_REFRESH,
  ROSTER_SLOTS,
  recruitPrice,
  refreshInnIfDue,
  rollRecruit,
  STARTING_STAT_MAX,
  STARTING_STAT_MIN,
} from '../inn'
import { createNewGame } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { STAT_NAMES } from '../stats'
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

  it('starts with nothing yet: no points, gear, deity or spells, and starting stats that match their stats', () => {
    const recruit = rollRecruit(new SeededDice(3), 'a1')
    expect(recruit).toMatchObject({ skillPoints: 0, attributePoints: 0, blessingsBought: 0, deity: null, spells: [] })
    expect(recruit.gear).toEqual({ weapon: null, armor: null, secondary: null })
    expect(recruit.startingStats).toEqual(recruit.stats)
  })

  it('rolls the same recruit from the same seed', () => {
    expect(rollRecruit(new SeededDice(9), 'a1')).toEqual(rollRecruit(new SeededDice(9), 'a1'))
  })
})

describe('isRosterFull', () => {
  const rosterOf = (size: number) => ({
    ...createNewGame(0),
    adventurers: Array.from({ length: size }, (_, i) => makeTestAdventurer({ id: `x${i}` })),
  })

  it('is false while a slot is free', () => {
    expect(isRosterFull(rosterOf(0))).toBe(false)
    expect(isRosterFull(rosterOf(ROSTER_SLOTS - 1))).toBe(false)
  })

  it('is true once every slot is taken', () => {
    expect(isRosterFull(rosterOf(ROSTER_SLOTS))).toBe(true)
  })
})

describe('recruitPrice', () => {
  it('is 50 copper for each stat point', () => {
    // makeTestAdventurer has 1 in all six stats: 6 points.
    expect(recruitPrice(makeTestAdventurer())).toBe(300)
  })

  it('costs more for a better recruit', () => {
    const better = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 6 } })
    expect(recruitPrice(better)).toBeGreaterThan(recruitPrice(makeTestAdventurer()))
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

  it('numbers the new ids on from the id counter', () => {
    const game = { ...createNewGame(1_000), nextAdventurerNumber: 7 }
    const ids = refreshInnIfDue(game, 1_000).recruits.map((recruit) => recruit.id)
    expect(ids).toEqual(Array.from({ length: RECRUITS_PER_REFRESH }, (_, i) => `a${7 + i}`))
  })

  it('rolls exactly these recruits from seed 42 (guards the order of the dice rolls, which saved games rely on)', () => {
    const after = refreshInnIfDue({ ...createNewGame(0), seed: 42 }, 0)
    expect(after.recruits.map((recruit) => [recruit.id, recruit.name, recruit.stats])).toEqual([
      ['a1', 'Zane', { strength: 3, intelligence: 6, agility: 5, wisdom: 2, faith: 4, toughness: 2 }],
      ['a2', 'Zane', { strength: 6, intelligence: 3, agility: 2, wisdom: 6, faith: 5, toughness: 2 }],
      ['a3', 'Hale', { strength: 4, intelligence: 5, agility: 4, wisdom: 1, faith: 3, toughness: 6 }],
    ])
    expect(after.seed).toBe(4103143747)
  })

  it('changes nothing before the refresh time', () => {
    const first = refreshInnIfDue(createNewGame(1_000), 1_000)
    expect(refreshInnIfDue(first, first.recruitsRefreshAt - 1)).toBe(first)
  })
})
