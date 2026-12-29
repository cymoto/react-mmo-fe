import { describe, expect, it } from 'vitest'
import { BANDIT_CAMP_ROAD_RAID, CONVOY_EVERY_MS } from '../../../config/map'
import { createNewGame, type GameState } from '../../../core/gameState'
import { SeededDice } from '../../../core/random'
import { campQuestName, clearedCamp, rollBanditCamp } from '../banditCamps'
import { roadRaidChance, villageRaidChance } from '../raids'
import { advanceWorld } from '../../worldClock/worldClock'
import { testVillage } from '../../tests/testMap'

/** A new game where every village's road has a bandit camp. */
const gameWithCampsEverywhere = (): GameState => {
  const game = createNewGame(0, 1)
  return { ...game, map: { ...game.map, villages: game.map.villages.map((village) => ({ ...village, banditCamp: true })) } }
}

describe('bandit camps', () => {
  it('make a convoy on that road much more likely to be robbed, but not the village itself', () => {
    const village = testVillage()
    const camped = { ...village, banditCamp: true }
    expect(roadRaidChance(camped)).toBeCloseTo(roadRaidChance(village) + BANDIT_CAMP_ROAD_RAID)
    expect(villageRaidChance(camped)).toBeCloseTo(villageRaidChance(village))
  })

  it('a garrison cuts the camp\'s robberies too', () => {
    const camped = testVillage({}, { banditCamp: true })
    const guarded = testVillage({ garrison: 3 }, { banditCamp: true })
    expect(roadRaidChance(guarded)).toBeLessThan(roadRaidChance(camped))
  })

  it('show up on roads now and then, on their own, with a line of news', () => {
    // Step from one convoy time to the next until the first camp appears, then look at that moment's news.
    let game = createNewGame(0, 1)
    for (let step = 1; step <= 300 && !game.map.villages.some((village) => village.banditCamp); step++) {
      game = advanceWorld(game, step * CONVOY_EVERY_MS)
    }
    const camped = game.map.villages.find((village) => village.banditCamp)
    expect(camped).toBeDefined()
    expect(game.map.log).toContain(`Bandits set up camp on the road to ${camped!.name}.`)
  })

  it('stay until a quest clears them', () => {
    const after = advanceWorld(gameWithCampsEverywhere(), 50 * CONVOY_EVERY_MS)
    expect(after.map.villages.every((village) => village.banditCamp)).toBe(true)
  })
})

describe('rollBanditCamp', () => {
  it('rolls no dice on a road that already has a camp, so the rolls after it stay the same', () => {
    const dice = new SeededDice(4)
    expect(rollBanditCamp(testVillage({}, { banditCamp: true }), dice)).toBe(false)
    expect(dice.seed).toBe(new SeededDice(4).seed)
  })

  it('rolls once on a road with no camp', () => {
    const dice = new SeededDice(4)
    rollBanditCamp(testVillage(), dice)
    expect(dice.seed).not.toBe(new SeededDice(4).seed)
  })
})

describe('clearing a camp', () => {
  it('takes the camp off the road and changes nothing else', () => {
    const camped = testVillage({ copperMine: 2 }, { banditCamp: true })
    expect(clearedCamp(camped)).toEqual({ ...camped, banditCamp: false })
  })

  it('has a quest named after the village', () => {
    expect(campQuestName(testVillage())).toBe('the bandit camp on the road to Ashford')
  })
})
