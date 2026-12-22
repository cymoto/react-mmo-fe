import { describe, expect, it } from 'vitest'
import { DEITIES, DEITY_IDS, isDeityId } from '../deities'

describe('DEITY_IDS', () => {
  it('lists every deity, each with a name and a line about them', () => {
    expect(DEITY_IDS).toEqual(['sun', 'moon'])
    for (const id of DEITY_IDS) {
      expect(DEITIES[id].name.length).toBeGreaterThan(0)
      expect(DEITIES[id].about.length).toBeGreaterThan(0)
    }
  })
})

describe('isDeityId', () => {
  it('is true for a real deity and false for anything else', () => {
    expect(isDeityId('sun')).toBe(true)
    expect(isDeityId('moon')).toBe(true)
    expect(isDeityId('nobody')).toBe(false)
  })
})
