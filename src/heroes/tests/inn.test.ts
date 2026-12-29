import { describe, expect, it } from 'vitest'
import { dismissAdventurer, hireRecruit, INN_REFRESH_MS, isRosterFull, RECRUITS_PER_REFRESH, ROSTER_SLOTS, recruitPrice, refreshInnIfDue } from '../inn'
import type { DismissAdventurerAction, HireRecruitAction } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import { isHeroLook } from '../heroLook'
import { makeTestAdventurer } from './testAdventurer'
import { gameWithAdventurer, testAction } from './testGame'
import { toMoney } from '../../economy/money'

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

  it('puts the items they carry back in the item stash', () => {
    const game = gameWithAdventurer({ items: { potion: 2 } }, { itemStash: { potion: 1 } })
    expect(dismiss(game).itemStash).toEqual({ potion: 3 })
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
