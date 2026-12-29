import { describe, expect, it } from 'vitest'
import { CONVOY_EVERY_MS, MOOD_BUILDINGS_COUNTED, VILLAGE_EVENT_CHANCE, VILLAGE_MOODS } from '../../config/map'
import { SeededDice } from '../../core/random'
import { roadRaidChance, villageRaidChance } from '../raids/raids'
import { describeMood, moodEndLine, moodIsOver, moodOutput, moodRaids, moodStartLine, moodChances, rollVillageEvent, withMood } from '../villageMoods'
import { villageRates, type Village } from '../villages'
import { advanceWorld } from '../worldClock/worldClock'
import { gameWithFirstVillage, testVillage, neverRaided, withBuildings } from './testMap'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

/** A village with one copper mine, so it makes 1 copper a second. */
function mineVillage(): Village {
  return testVillage({ copperMine: 1 })
}


describe('what a mood does', () => {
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

  it('a village in no mood makes and is raided as normal', () => {
    expect(moodOutput(mineVillage())).toBe(1)
    expect(moodRaids(mineVillage())).toBe(1)
  })
})

describe('how long a mood lasts', () => {
  it('starts now and ends after the time in the config', () => {
    expect(withMood(mineVillage(), 'festival', 1000).mood).toEqual({ kind: 'festival', endsAt: 1000 + VILLAGE_MOODS.festival.lastsMs })
  })

  it('is over once its end time comes, and a village in no mood has no mood to be over', () => {
    const festive = withMood(mineVillage(), 'festival', 0)
    expect(moodIsOver(festive, VILLAGE_MOODS.festival.lastsMs - 1)).toBe(false)
    expect(moodIsOver(festive, VILLAGE_MOODS.festival.lastsMs)).toBe(true)
    expect(moodIsOver(mineVillage(), 1e12)).toBe(false)
  })

  it('ends when its time is up, and the village goes back to normal', () => {
    const ends = VILLAGE_MOODS.festival.lastsMs
    const after = advanceWorld(gameWithFirstVillage(neverRaided(withMood(mineVillage(), 'festival', 0))), ends + 10_000)
    expect(after.map.villages[0].mood).toBeNull()
    expect(after.map.log.some((line) => line.includes('festival is over'))).toBe(true)
  })

  it('makes extra only while it lasts', () => {
    // A huge stockpile keeps everything in the village, so we can count what it made.
    const keepsEverything = { ...withMood(mineVillage(), 'festival', 0), stockpile: { ...mineVillage().stockpile, copper: 1e9 } }
    const ends = VILLAGE_MOODS.festival.lastsMs
    const after = advanceWorld(gameWithFirstVillage(neverRaided(keepsEverything)), ends + 100_000)
    // The festival rate until `ends`, then 1 a second for the last 100 seconds.
    expect(after.map.villages[0].stored.copper).toBeCloseTo((ends / 1000) * VILLAGE_MOODS.festival.output + 100, 0)
  })
})

describe('rollVillageEvent', () => {
  it('festivals and sicknesses come now and then, on their own', () => {
    const after = advanceWorld(gameWithFirstVillage(mineVillage()), 200 * CONVOY_EVERY_MS)
    const happened = after.map.log.join(' ')
    expect(after.map.villages.some((village) => village.mood !== null) || /festival|sickness/.test(happened)).toBe(true)
  })

  it('gives only festivals and sicknesses, and sometimes nothing', () => {
    const rolls = Array.from({ length: 500 }, (_, seed) => rollVillageEvent(mineVillage(), new SeededDice(seed)))
    expect(new Set(rolls)).toEqual(new Set([null, 'festival', 'sickness']))
  })

  it('rolls no dice for a village that is already in a mood', () => {
    const dice = new SeededDice(3)
    expect(rollVillageEvent(withMood(mineVillage(), 'sickness', 0), dice)).toBeNull()
    expect(dice.seed).toBe(new SeededDice(3).seed)
  })
})

// n: "each one change by 5% cap at 10". Each hospital takes 5% off the base chance of a
// sickness (so 10 make it half as likely), and each community center adds 5% to the base
// chance of a festival (10 make it 1.5 times as likely). Buildings past the 10th add nothing.
describe('moodChances: hospitals and community centers', () => {
  const half = VILLAGE_EVENT_CHANCE / 2

  it('with neither, a festival and a sickness are each half the event chance', () => {
    expect(moodChances(mineVillage())).toEqual({ festival: half, sickness: half })
  })

  it('each hospital makes a sickness 5% less likely, and leaves festivals alone', () => {
    const chances = moodChances(withBuildings(mineVillage(), { hospital: 2 }))
    expect(chances.sickness).toBeCloseTo(half * 0.9)
    expect(chances.festival).toBeCloseTo(half)
  })

  it('each community center makes a festival 5% more likely, and leaves sicknesses alone', () => {
    const chances = moodChances(withBuildings(mineVillage(), { communityCenter: 4 }))
    expect(chances.festival).toBeCloseTo(half * 1.2)
    expect(chances.sickness).toBeCloseTo(half)
  })

  it('counts at most 10 of each, so 50% at most', () => {
    expect(MOOD_BUILDINGS_COUNTED).toBe(10)
    const ten = moodChances(withBuildings(mineVillage(), { hospital: 10, communityCenter: 10 }))
    const lots = moodChances(withBuildings(mineVillage(), { hospital: 25, communityCenter: 25 }))
    expect(ten.sickness).toBeCloseTo(half * 0.5)
    expect(ten.festival).toBeCloseTo(half * 1.5)
    expect(lots).toEqual(ten)
  })

  it('a village from an old save with no count for them reads as none', () => {
    const old = mineVillage()
    const buildings: Partial<Village['buildings']> = { ...old.buildings }
    delete buildings.hospital
    delete buildings.communityCenter
    expect(moodChances({ ...old, buildings: buildings as Village['buildings'] })).toEqual({ festival: half, sickness: half })
  })
})

describe('rollVillageEvent with hospitals and community centers', () => {
  /** How many of 4000 seeded rolls give this mood in this village. */
  function count(village: Village, kind: 'festival' | 'sickness'): number {
    return Array.from({ length: 4000 }, (_, seed) => rollVillageEvent(village, new SeededDice(seed))).filter((mood) => mood === kind).length
  }

  it('ten hospitals bring fewer sicknesses, ten community centers more festivals', () => {
    const plain = mineVillage()
    expect(count(withBuildings(plain, { hospital: 10 }), 'sickness')).toBeLessThan(count(plain, 'sickness'))
    expect(count(withBuildings(plain, { communityCenter: 10 }), 'festival')).toBeGreaterThan(count(plain, 'festival'))
  })

  it('rolls just the same as before for a village with neither (the same dice give the same mood)', () => {
    for (let seed = 0; seed < 200; seed++) {
      const dice = new SeededDice(seed)
      const first = dice.next()
      const second = dice.next()
      const before = first >= VILLAGE_EVENT_CHANCE ? null : second < 0.5 ? 'festival' : 'sickness'
      expect(rollVillageEvent(mineVillage(), new SeededDice(seed))).toBe(before)
    }
  })
})

describe('mood words', () => {
  it('describes itself for the village panel, with the time left', () => {
    expect(describeMood({ kind: 'festival', endsAt: 2 * HOUR }, HOUR / 2)).toBe('Festival: makes 50% more for 1h 30m more')
    expect(describeMood({ kind: 'sickness', endsAt: 45 * MINUTE }, 0)).toBe('Sickness: makes 50% less for 45m more')
    expect(describeMood({ kind: 'grateful', endsAt: 4 * HOUR }, 0)).toBe('Grateful: makes 25% more, raided 50% less often for 4h 0m more')
  })

  it('rounds the time left up to the minute, and never below 0', () => {
    expect(describeMood({ kind: 'festival', endsAt: MINUTE + 1 }, 0)).toMatch(/for 2m more$/)
    expect(describeMood({ kind: 'festival', endsAt: 0 }, HOUR)).toMatch(/for 0m more$/)
  })

  it('has a line of news for when each mood starts and ends', () => {
    const village = mineVillage()
    expect(moodStartLine(village, 'festival')).toBe('Ashford holds a festival. It makes more for a while.')
    expect(moodStartLine(village, 'sickness')).toBe('A sickness spreads in Ashford. It makes less for a while.')
    expect(moodStartLine(village, 'grateful')).toBe("Word of your party's kindness reaches Ashford. It's grateful for a while.")
    expect(moodEndLine(village, 'festival')).toBe('The festival is over in Ashford.')
    expect(moodEndLine(village, 'sickness')).toBe('The sickness has passed in Ashford.')
    expect(moodEndLine(village, 'grateful')).toBe('Ashford is back to normal.')
  })
})
