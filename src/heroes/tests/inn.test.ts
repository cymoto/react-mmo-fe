import { describe, expect, it } from 'vitest'
import {
  dismissAdventurer,
  hireRecruit,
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
import type { DismissAdventurerAction, HireRecruitAction } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { STAT_NAMES } from '../stats'
import { isHeroLook } from '../heroLook'
import { makeTestAdventurer } from './testAdventurer'
import { gameWithAdventurer, testAction } from './testGame'
import { toMoney } from '../../economy/money'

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

  it('doesn’t count your own character against the slots', () => {
    const full = rosterOf(ROSTER_SLOTS)
    const withYou = { ...full, adventurers: [...full.adventurers, makeTestAdventurer({ id: 'you' })], playerHeroId: 'you' }
    expect(isRosterFull({ ...withYou, adventurers: withYou.adventurers.slice(1) })).toBe(false)
    expect(isRosterFull(withYou)).toBe(true)
  })
})

describe('recruitPrice', () => {
  it('is 250 copper (5 x 50) for each stat point', () => {
    // makeTestAdventurer has 1 in all six stats: 6 points.
    expect(recruitPrice(makeTestAdventurer())).toBe(1_500)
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

  it('gives each new recruit a valid look, the same every time from the same save', () => {
    const before = { ...createNewGame(0), seed: 42 }
    const after = refreshInnIfDue(before, 0)
    for (const recruit of after.recruits) expect(isHeroLook(recruit.look)).toBe(true)
    expect(refreshInnIfDue(before, 0).recruits.map((recruit) => recruit.look)).toEqual(after.recruits.map((recruit) => recruit.look))
  })

  it('changes nothing before the refresh time', () => {
    const first = refreshInnIfDue(createNewGame(1_000), 1_000)
    expect(refreshInnIfDue(first, first.recruitsRefreshAt - 1)).toBe(first)
  })
})

describe('hireRecruit', () => {
  const recruit = makeTestAdventurer({ id: 'a5', name: 'Wren' })
  const price = recruitPrice(recruit)
  const innWith = (extra: Partial<GameState> = {}) => ({ ...createNewGame(0), recruits: [recruit], copper: toMoney(price), ...extra })
  const hire = (state: GameState, id = 'a5') => hireRecruit(state, testAction('hireRecruit', { recruit: id }) as HireRecruitAction)

  it('pays the price, moves the recruit onto the roster and off the inn’s list', () => {
    const after = hire(innWith())
    expect(after.copper).toBe(0n)
    expect(after.adventurers).toEqual([recruit])
    expect(after.recruits).toEqual([])
  })

  it('keeps the look the recruit was rolled with', () => {
    const look = { gender: 'female', skin: 'pale', hair: 'braid', hairColor: 'teal' } as const
    const after = hire(innWith({ recruits: [{ ...recruit, look }] }))
    expect(after.adventurers[0].look).toEqual(look)
  })

  it('adds the new hire after the adventurers already on the roster', () => {
    const before = innWith({ adventurers: [makeTestAdventurer({ id: 'a1' })] })
    expect(hire(before).adventurers.map((adventurer) => adventurer.id)).toEqual(['a1', 'a5'])
  })

  it('does nothing without enough copper', () => {
    const poor = innWith({ copper: toMoney(price - 1) })
    expect(hire(poor)).toBe(poor)
  })

  it('does nothing when the roster is full', () => {
    const full = Array.from({ length: ROSTER_SLOTS }, (_, i) => makeTestAdventurer({ id: `h${i}` }))
    const crowded = innWith({ adventurers: full })
    expect(hire(crowded)).toBe(crowded)
  })

  it('does nothing for a recruit who isn’t at the inn', () => {
    const game = innWith()
    expect(hire(game, 'a9')).toBe(game)
  })
})

describe('dismissAdventurer', () => {
  const dismiss = (state: GameState, id = 'a1') =>
    dismissAdventurer(state, testAction('dismissAdventurer', { adventurer: id }) as DismissAdventurerAction)

  it('takes the adventurer off the roster and puts their gear back in the stash', () => {
    const game = gameWithAdventurer({ gear: { weapon: 'dagger', armor: 'leather-armor' } })
    const after = dismiss(game)
    expect(after.adventurers).toEqual([])
    expect(after.stash).toEqual(['dagger', 'leather-armor'])
  })

  it('does nothing for an adventurer who isn’t on the roster', () => {
    const game = gameWithAdventurer()
    expect(dismiss(game, 'a9')).toBe(game)
  })

  it('never lets your own character go', () => {
    const game = gameWithAdventurer({}, { playerHeroId: 'a1' })
    expect(dismiss(game)).toBe(game)
  })
})
