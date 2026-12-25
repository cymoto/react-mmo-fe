import { describe, expect, it } from 'vitest'
import { PLAYER_STAT_POINTS, PLAYER_STAT_START } from '../../../config/playerCharacter'
import { canLower, canRaise, isReadyToStart, lowered, newDraft, raised, withGender } from '../characterDraft'

describe('the character maker’s draft', () => {
  it('starts with no name, every stat at the start and all the points to spend', () => {
    const draft = newDraft()
    expect(draft.name).toBe('')
    expect(Object.values(draft.stats).every((value) => value === PLAYER_STAT_START)).toBe(true)
    expect(isReadyToStart(draft)).toBe(false)
  })

  it('raises a stat only while points are left, and lowers it only above the start', () => {
    let stats = newDraft().stats
    expect(canLower(stats, 'strength')).toBe(false)
    for (let i = 0; i < PLAYER_STAT_POINTS; i++) stats = raised(stats, 'strength')
    expect(stats.strength).toBe(PLAYER_STAT_START + PLAYER_STAT_POINTS)
    expect(canRaise(stats)).toBe(false)
    expect(raised(stats, 'agility')).toBe(stats)
    expect(canLower(stats, 'strength')).toBe(true)
    expect(lowered(stats, 'strength').strength).toBe(PLAYER_STAT_START + PLAYER_STAT_POINTS - 1)
    expect(lowered(stats, 'agility')).toBe(stats)
  })

  it('is ready once it has a name and every point is spent', () => {
    let stats = newDraft().stats
    for (let i = 0; i < PLAYER_STAT_POINTS; i++) stats = raised(stats, 'faith')
    expect(isReadyToStart({ ...newDraft(), stats, name: '  ' })).toBe(false)
    expect(isReadyToStart({ ...newDraft(), stats, name: 'Rook' })).toBe(true)
  })

  it('switching gender picks a hair style that gender has, and keeps the other choices', () => {
    const look = { gender: 'male', skin: 'brown', hair: 'spiky', hairColor: 'teal' } as const
    expect(withGender(look, 'female')).toEqual({ gender: 'female', skin: 'brown', hair: 'ponytail', hairColor: 'teal' })
    expect(withGender(look, 'male')).toEqual(look)
  })
})
