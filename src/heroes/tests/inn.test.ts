import { describe, expect, it } from 'vitest'
import { INN_REFRESH_MS, isRosterFull, RECRUITS_PER_REFRESH, ROSTER_SLOTS, recruitPrice, refreshInnIfDue, rosterSlotsUsed } from '../inn'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { isHeroLook } from '../heroLook'
import { makeTestAdventurer } from './testAdventurer'
import { gameWithAdventurer, testAction } from './testGame'
import { toMoney } from '../../economy/money'
import { withScoutingParty } from '../../quests/expeditions/scouting/tests/testScouting'

describe('the inn list size', () => {
  it('offers 6 recruits at a time (n: "put 6 recruits at a time into inn")', () => {
    expect(RECRUITS_PER_REFRESH).toBe(6)
  })
})

describe('isRosterFull', () => {
  const rosterOf = (size: number) => ({
    ...createNewGame(0),
    adventurers: Array.from({ length: size }, (_, i) => makeTestAdventurer({ id: `x${i}` })),
  })

  it('is false while a slot is free, and true once every slot is taken', () => {
    expect(isRosterFull(rosterOf(0))).toBe(false)
    expect(isRosterFull(rosterOf(ROSTER_SLOTS - 1))).toBe(false)
    expect(isRosterFull(rosterOf(ROSTER_SLOTS))).toBe(true)
  })

  it('doesn’t count your own character against the slots', () => {
    const full = rosterOf(ROSTER_SLOTS)
    const withYou = { ...full, adventurers: [...full.adventurers, makeTestAdventurer({ id: 'you' })], playerHeroId: 'you' }
    expect(isRosterFull({ ...withYou, adventurers: withYou.adventurers.slice(1) })).toBe(false)
    expect(isRosterFull(withYou)).toBe(true)
  })

  it('doesn’t count a unique hero like Noelani against the slots either (n)', () => {
    const almostFull = rosterOf(ROSTER_SLOTS - 1)
    const withNoelani = { ...almostFull, adventurers: [...almostFull.adventurers, makeTestAdventurer({ id: 'noelani', uniqueHeroId: 'noelani' })] }
    expect(rosterSlotsUsed(withNoelani)).toBe(ROSTER_SLOTS - 1)
    expect(isRosterFull(withNoelani)).toBe(false)
  })
})

describe('recruitPrice', () => {
  // (The price itself, 5 x 50 copper a stat point, is checked in src/config/tests/prices.test.ts.)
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

  it('moves the seed on, so the next list is different', () => {
    const game = createNewGame(1_000)
    const first = refreshInnIfDue(game, 1_000)
    const second = refreshInnIfDue(first, first.recruitsRefreshAt)
    expect(second.seed).not.toBe(first.seed)
    expect(second.recruits.map((r) => r.stats)).not.toEqual(first.recruits.map((r) => r.stats))
  })

  it('numbers each new recruit’s own id on from the id counter, and moves the counter on', () => {
    const game = { ...createNewGame(1_000), nextAdventurerNumber: 7 }
    const after = refreshInnIfDue(game, 1_000)
    expect(after.recruits.map((recruit) => recruit.id)).toEqual(Array.from({ length: RECRUITS_PER_REFRESH }, (_, i) => `a${7 + i}`))
    expect(after.nextAdventurerNumber).toBe(7 + RECRUITS_PER_REFRESH)
  })

  it('rolls exactly these recruits from seed 42 (guards the order of the dice rolls, which saved games rely on)', () => {
    const after = refreshInnIfDue({ ...createNewGame(0), seed: 42 }, 0)
    expect(after.recruits.map((recruit) => [recruit.id, recruit.name, recruit.stats])).toEqual([
      ['a1', 'Zane', { strength: 3, intelligence: 6, agility: 5, wisdom: 2, faith: 4, toughness: 2 }],
      ['a2', 'Zane', { strength: 6, intelligence: 3, agility: 2, wisdom: 6, faith: 5, toughness: 2 }],
      ['a3', 'Hale', { strength: 4, intelligence: 5, agility: 4, wisdom: 1, faith: 3, toughness: 6 }],
      ['a4', 'Cassian', { strength: 4, intelligence: 1, agility: 2, wisdom: 1, faith: 2, toughness: 5 }],
      ['a5', 'Vesna', { strength: 1, intelligence: 2, agility: 6, wisdom: 3, faith: 5, toughness: 2 }],
      ['a6', 'Rook', { strength: 1, intelligence: 1, agility: 4, wisdom: 4, faith: 2, toughness: 4 }],
    ])
    expect(after.seed).toBe(3911320156)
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
  // Through applyAction, so these also check the action reaches the rule.
  const hire = (state: GameState, id = 'a5') => applyAction(state, testAction('hireRecruit', { recruit: id }))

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

  // A hire that can't happen gives back the very same state.
  it.each([
    ['without enough copper', () => innWith({ copper: toMoney(price - 1) }), 'a5'],
    ['when the roster is full', () => innWith({ adventurers: Array.from({ length: ROSTER_SLOTS }, (_, i) => makeTestAdventurer({ id: `h${i}` })) }), 'a5'],
    ['for a recruit who isn’t at the inn', () => innWith(), 'a9'],
  ])('does nothing %s', (_why, makeGame, id) => {
    const game = makeGame()
    expect(hire(game, id)).toBe(game)
  })
})

describe('dismissAdventurer', () => {
  // Through applyAction, so these also check the action reaches the rule.
  const dismiss = (state: GameState, id = 'a1') => applyAction(state, testAction('dismissAdventurer', { adventurer: id }))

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

  it('never lets a hero go while they’re away with a scouting party (n)', () => {
    const game = withScoutingParty(gameWithAdventurer(), ['a1'])
    expect(dismiss(game)).toBe(game)
  })

  it('never lets a unique hero go, like Noelani (n)', () => {
    const game = gameWithAdventurer({ uniqueHeroId: 'noelani' })
    expect(dismiss(game)).toBe(game)
  })
})
