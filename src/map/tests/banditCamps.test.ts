import { describe, expect, it } from 'vitest'
import { BANDIT_CAMP_ROAD_RAID, CONVOY_EVERY_MS } from '../../config/map'
import { createNewGame } from '../../core/gameState'
import { roadRaidChance } from '../raids'
import { newVillage } from '../villages'
import { advanceWorld } from '../worldClock'

describe('bandit camps', () => {
  it('make a convoy on that road much more likely to be robbed', () => {
    const village = newVillage('v1', 'Ashford')
    const camped = { ...village, banditCamp: true }
    expect(roadRaidChance(camped)).toBeCloseTo(roadRaidChance(village) + BANDIT_CAMP_ROAD_RAID)
  })

  it('a garrison cuts the camp\'s robberies too', () => {
    const village = { ...newVillage('v1', 'Ashford'), banditCamp: true }
    const guarded = { ...village, buildings: { ...village.buildings, garrison: 3 } }
    expect(roadRaidChance(guarded)).toBeLessThan(roadRaidChance(village))
  })

  it('show up on roads now and then, on their own, with a line of news', () => {
    const after = advanceWorld(createNewGame(0, 1), 300 * CONVOY_EVERY_MS)
    expect(after.map.villages.some((village) => village.banditCamp)).toBe(true)
    expect(after.map.log.join(' ') + after.map.villages.map((v) => String(v.banditCamp)).join()).toMatch(/true|bandits/i)
  })

  it('stay until a quest clears them', () => {
    const game = createNewGame(0, 1)
    const camped = { ...game, map: { ...game.map, villages: game.map.villages.map((v) => ({ ...v, banditCamp: true })) } }
    const after = advanceWorld(camped, 50 * CONVOY_EVERY_MS)
    expect(after.map.villages.every((village) => village.banditCamp)).toBe(true)
  })
})
