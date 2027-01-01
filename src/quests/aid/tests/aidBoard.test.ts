import { describe, expect, it } from 'vitest'
import { AID_BASE_REWARD_COPPER, AID_CARGO_MAX, AID_CARGO_MIN, AID_QUEST_EVERY_HOURS, AID_REWARD_PER_STEP_COPPER, AID_STOP_PLANS } from '../../../config/aidQuests'
import { createNewGame } from '../../../core/gameState'
import { SeededDice } from '../../../core/random'
import { withEveryTownOpen } from '../../../map/tests/testMap'
import { hours } from '../../../port/port'
import { fillQuestBoard } from '../../questBoard'
import { makeTestLibrary } from '../../story/tests/testStory'
import { aidChallengeRating, aidOfferOnBoard, aidReward, aidSteps, refreshAidQuestIfDue, rollAidOffer } from '../aidBoard'

describe('the aid quest config', () => {
  it('starts every route’s plan with an event, and gives each sea route 2 sea fights', () => {
    for (const plan of Object.values(AID_STOP_PLANS)) expect(plan[0]).toBe('event')
    expect(AID_STOP_PLANS.naval.filter((kind) => kind === 'sea')).toHaveLength(2)
    expect(AID_STOP_PLANS.both.filter((kind) => kind === 'sea')).toHaveLength(2)
    expect(AID_STOP_PLANS.both.filter((kind) => kind === 'convoy').length).toBeGreaterThan(0)
  })
})

describe('aidSteps', () => {
  it('counts each 100 of food and medicine together above the smallest aid quest', () => {
    expect(aidSteps({ food: AID_CARGO_MIN, medicine: AID_CARGO_MIN })).toBe(0)
    expect(aidSteps({ food: 140, medicine: 60 })).toBe(1)
    expect(aidSteps({ food: 500, medicine: 500 })).toBe(9)
  })
})

describe('aidReward and aidChallengeRating', () => {
  it('pays more and brings tougher enemies for more cargo', () => {
    const small = { food: 50, medicine: 50 }
    const big = { food: 500, medicine: 500 }
    expect(aidReward(small, 4).copper).toBe(AID_BASE_REWARD_COPPER)
    expect(aidReward(big, 4).copper).toBe(AID_BASE_REWARD_COPPER + 9 * AID_REWARD_PER_STEP_COPPER)
    expect(aidChallengeRating(big)).toBeGreaterThan(aidChallengeRating(small))
  })
})

describe('rollAidOffer', () => {
  it('rolls a kingdom in need, food and medicine from 50 to 500 in tens, and a ground route while the port is shut', () => {
    for (let seed = 0; seed < 30; seed++) {
      const offer = rollAidOffer(new SeededDice(seed), 'aid1', false)
      const aid = offer.aid!
      expect(offer.name).toBe(`${aid.kingdom} needs aid`)
      expect(aid.route).toBe('ground')
      for (const amount of [aid.cargo.food, aid.cargo.medicine]) {
        expect(amount).toBeGreaterThanOrEqual(AID_CARGO_MIN)
        expect(amount).toBeLessThanOrEqual(AID_CARGO_MAX)
        expect(amount % 10).toBe(0)
      }
      expect(offer.stops).toBe(AID_STOP_PLANS.ground.length)
      expect(offer.clearsCamp).toBeNull()
    }
  })

  it('rolls every route once the port is open', () => {
    const routes = new Set(Array.from({ length: 40 }, (_, seed) => rollAidOffer(new SeededDice(seed), 'aid1', true).aid!.route))
    expect([...routes].sort()).toEqual(['both', 'ground', 'naval'])
  })

  it('rolls the same quest from the same dice', () => {
    expect(rollAidOffer(new SeededDice(4), 'aid1', true)).toEqual(rollAidOffer(new SeededDice(4), 'aid1', true))
  })
})

describe('refreshAidQuestIfDue', () => {
  const library = makeTestLibrary()

  it('puts one aid quest on the board of a new game, beside the usual quests, without moving the game’s dice', () => {
    const board = fillQuestBoard(createNewGame(0, 5), library)
    const refreshed = refreshAidQuestIfDue(board, 0)
    expect(aidOfferOnBoard(refreshed)).toBeDefined()
    expect(refreshed.questOffers).toHaveLength(board.questOffers.length + 1)
    expect(refreshed.seed).toBe(board.seed)
    expect(refreshed.aidBoard!.nextRollAt).toBe(hours(AID_QUEST_EVERY_HOURS))
  })

  it('leaves the board alone until the next roll is due, then swaps the waiting aid quest for a new one', () => {
    const first = refreshAidQuestIfDue(withEveryTownOpen(createNewGame(0, 5)), 0)
    expect(refreshAidQuestIfDue(first, hours(1))).toBe(first)
    const later = refreshAidQuestIfDue(first, hours(AID_QUEST_EVERY_HOURS))
    const aidOffers = later.questOffers.filter((offer) => offer.aid)
    expect(aidOffers).toHaveLength(1)
    expect(aidOffers[0].id).not.toBe(aidOfferOnBoard(first)!.id)
  })

  it('doesn’t count the aid quest as one of the usual quests when the board fills', () => {
    // Every town open, so the board holds just its usual number (no extra quests for locked towns).
    const withAid = refreshAidQuestIfDue(withEveryTownOpen(createNewGame(0, 5)), 0)
    const filled = fillQuestBoard(withAid, library)
    expect(filled.questOffers.filter((offer) => !offer.aid)).toHaveLength(3)
  })
})
