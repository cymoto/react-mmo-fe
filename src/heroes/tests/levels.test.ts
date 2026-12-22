import { describe, expect, it } from 'vitest'
import { addExperience, experienceForNextLevel } from '../levels'
import { makeTestAdventurer } from './testAdventurer'

describe('experienceForNextLevel', () => {
  it('is 100 times the current level', () => {
    expect(experienceForNextLevel(1)).toBe(100)
    expect(experienceForNextLevel(5)).toBe(500)
  })
})

describe('addExperience', () => {
  it('keeps the experience when it is not enough for a level', () => {
    const after = addExperience(makeTestAdventurer(), 60)
    expect(after.level).toBe(1)
    expect(after.experience).toBe(60)
  })

  it('levels up, keeps the leftover and gives 4 skill points', () => {
    const after = addExperience(makeTestAdventurer(), 130)
    expect(after.level).toBe(2)
    expect(after.experience).toBe(30)
    expect(after.skillPoints).toBe(4)
    expect(after.attributePoints).toBe(0)
  })

  it('can level up more than once', () => {
    // Level 1 needs 100, level 2 needs 200: 300 in total reaches level 3.
    const after = addExperience(makeTestAdventurer(), 300)
    expect(after.level).toBe(3)
    expect(after.experience).toBe(0)
    expect(after.skillPoints).toBe(8)
  })

  it('gives 1 attribute point on every 4th level', () => {
    const atLevel3 = { ...makeTestAdventurer(), level: 3 }
    const after = addExperience(atLevel3, 300)
    expect(after.level).toBe(4)
    expect(after.attributePoints).toBe(1)
  })

  it('does not change the adventurer it was given', () => {
    const adventurer = makeTestAdventurer()
    addExperience(adventurer, 500)
    expect(adventurer.level).toBe(1)
  })
})
