import { describe, expect, it } from 'vitest'
import { CONVOY_EVERY_MS, VILLAGE_MOODS } from '../../config/map'
import { createNewGame, type GameState } from '../../core/gameState'
import { roadRaidChance, villageRaidChance } from '../raids'
import { describeMood, withMood } from '../villageMoods'
import { newVillage, villageRates, type Village } from '../villages'
import { advanceWorld } from '../worldClock'

const HOUR = 60 * 60 * 1000

/** A village with one copper mine, so it makes 1 copper a second. */
function mineVillage(): Village {
  const village = newVillage('v1', 'Ashford')
  return { ...village, buildings: { ...village.buildings, copperMine: 1 } }
}

/** A new game at time 0 whose first village is this one. */
function gameWith(first: Village): GameState {
  const game = createNewGame(0, 1)
  return { ...game, map: { ...game.map, villages: [first, ...game.map.villages.slice(1)] } }
}

describe('village moods', () => {
  it('a festival makes the village make more, a sickness less', () => {
    expect(villageRates(withMood(mineVillage(), 'festival', 0)).copper).toBe(VILLAGE_MOODS.festival.output)
    expect(villageRates(withMood(mineVillage(), 'sickness', 0)).copper).toBe(VILLAGE_MOODS.sickness.output)
    expect(VILLAGE_MOODS.festival.output).toBeGreaterThan(1)
    expect(VILLAGE_MOODS.sickness.output).toBeLessThan(1)
  })

  it('a grateful village makes more and is raided less, on the road too', () => {
    const grateful = withMood(mineVillage(), 'grateful', 0)
    expect(villageRates(grateful).copper).toBe(VILLAGE_MOODS.grateful.output)
    expect(villageRaidChance(grateful)).toBeLessThan(villageRaidChance(mineVillage()))
    expect(roadRaidChance(grateful)).toBeLessThan(roadRaidChance(mineVillage()))
  })

  it('ends when its time is up, and the village goes back to normal', () => {
    const village = withMood(mineVillage(), 'festival', 0)
    const ends = VILLAGE_MOODS.festival.lastsMs
    const after = advanceWorld(gameWith({ ...village, buildings: { ...village.buildings, garrison: 200 } }), ends + 10_000)
    expect(after.map.villages[0].mood).toBeNull()
    // Made extra up to the end, then normal: festival rate until `ends`, then 1 a second, less what convoys took.
    expect(after.map.log.some((line) => line.includes('festival is over'))).toBe(true)
  })

  it('makes extra only while it lasts', () => {
    const village = { ...withMood(mineVillage(), 'festival', 0), stockpile: { ...mineVillage().stockpile, copper: 1e9 } }
    const garrisoned = { ...village, buildings: { ...village.buildings, garrison: 200 } }
    const ends = VILLAGE_MOODS.festival.lastsMs
    const after = advanceWorld(gameWith(garrisoned), ends + 100_000)
    expect(after.map.villages[0].stored.copper).toBeCloseTo((ends / 1000) * VILLAGE_MOODS.festival.output + 100, 0)
  })

  it('festivals and sicknesses come now and then, on their own', () => {
    const after = advanceWorld(gameWith(mineVillage()), 200 * CONVOY_EVERY_MS)
    const happened = after.map.log.join(' ')
    expect(after.map.villages.some((village) => village.mood !== null) || /festival|sickness/.test(happened)).toBe(true)
  })

  it('describes itself for the village panel', () => {
    expect(describeMood(withMood(mineVillage(), 'festival', 0).mood!, HOUR / 2)).toMatch(/Festival/)
  })
})
