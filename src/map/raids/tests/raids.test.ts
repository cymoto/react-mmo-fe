import { describe, expect, it } from 'vitest'
import { emptyResources } from '../../resources'
import { noTroops } from '../../../config/troops'
import { defenseChance, roadRaidChance, villageRaidChance } from '../raids'
import { withMood } from '../../villageMoods'
import { testVillage } from '../../tests/testMap'

/** A village with a garrison at this level (and these troops at home). */
const withGarrison = (garrisonLevel: number, troops = noTroops()) => testVillage({ garrison: 1 }, { garrisonLevel, troops })

describe('raid chances', () => {
  it('a village with no garrison has a 10% chance of a raid each convoy time, and its road 10% per convoy', () => {
    expect(villageRaidChance(testVillage())).toBeCloseTo(0.1)
    expect(roadRaidChance(testVillage())).toBeCloseTo(0.1)
  })

  it('each garrison level cuts both chances by a fifth', () => {
    expect(villageRaidChance(withGarrison(1))).toBeCloseTo(0.08)
    expect(roadRaidChance(withGarrison(2))).toBeCloseTo(0.064)
  })

  it('a grateful village is raided half as often, and so is its road', () => {
    const grateful = withMood(testVillage(), 'grateful', 0)
    expect(villageRaidChance(grateful)).toBeCloseTo(0.05)
    expect(roadRaidChance(grateful)).toBeCloseTo(0.05)
  })

  it('a bandit camp makes the road riskier but not the village itself', () => {
    const camped = testVillage({}, { banditCamp: true })
    expect(villageRaidChance(camped)).toBeCloseTo(villageRaidChance(testVillage()))
    expect(roadRaidChance(camped)).toBeGreaterThan(roadRaidChance(testVillage()))
  })
})

describe('beating off a raid without a battle', () => {
  it('never happens with no troops at home, however much is stored or however high the garrison', () => {
    expect(defenseChance(testVillage())).toBe(0)
    expect(defenseChance(withGarrison(5))).toBe(0)
    expect(defenseChance(testVillage({}, { stored: { ...emptyResources(), arrows: 100_000 } }))).toBe(0)
  })

  it('each troop at home adds its share: 6% a rifleman, 7% a guard, 8% a mortarman, 4% a priest', () => {
    expect(defenseChance(withGarrison(1, { rifleman: 1, guard: 1, mortarman: 1, priest: 1, pirate: 0 }))).toBeCloseTo(0.25)
    expect(defenseChance(withGarrison(1, { ...noTroops(), guard: 2 }))).toBeCloseTo(0.14)
  })

  it('each garrison level above 1 makes the troops’ share 10% bigger', () => {
    expect(defenseChance(withGarrison(3, { ...noTroops(), guard: 2 }))).toBeCloseTo(0.14 * 1.2)
  })

  it('never goes above 90%', () => {
    expect(defenseChance(withGarrison(10, { ...noTroops(), mortarman: 40 }))).toBeCloseTo(0.9)
  })
})
