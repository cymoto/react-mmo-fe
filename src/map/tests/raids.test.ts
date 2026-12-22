import { describe, expect, it } from 'vitest'
import { emptyResources } from '../resources'
import { defenseChance, roadRaidChance, villageRaidChance } from '../raids'
import { newVillage } from '../villages'

const plain = newVillage('v1', 'Ashford')
const withGarrisons = (count: number) => ({ ...plain, buildings: { ...plain.buildings, garrison: count } })

describe('raids', () => {
  it('a village with no garrison has a 10% chance of a raid each hour, and its road 10% per convoy', () => {
    expect(villageRaidChance(plain)).toBeCloseTo(0.1)
    expect(roadRaidChance(plain)).toBeCloseTo(0.1)
  })

  it('each garrison cuts both chances by a fifth', () => {
    expect(villageRaidChance(withGarrisons(1))).toBeCloseTo(0.08)
    expect(roadRaidChance(withGarrisons(2))).toBeCloseTo(0.064)
  })

  it('a village beats off a raid 20% of the time, plus 1% per 100 items stored, up to 80%', () => {
    expect(defenseChance(plain)).toBeCloseTo(0.2)
    expect(defenseChance({ ...plain, stored: { ...emptyResources(), arrows: 500 } })).toBeCloseTo(0.25)
    expect(defenseChance({ ...plain, stored: { ...emptyResources(), arrows: 100_000 } })).toBeCloseTo(0.8)
  })
})
