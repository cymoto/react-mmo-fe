import { describe, expect, it } from 'vitest'
import type { Adventurer } from '../../heroes/adventurers'
import { stillHired, togglePick } from '../partyPicks'

describe('togglePick', () => {
  it('adds someone not picked at the end', () => {
    expect(togglePick(['a1'], 'a2')).toEqual(['a1', 'a2'])
  })

  it('takes out someone already picked', () => {
    expect(togglePick(['a1', 'a2'], 'a1')).toEqual(['a2'])
  })
})

describe('stillHired', () => {
  it('drops picks who have since been dismissed, keeping the order', () => {
    const roster = [{ id: 'a3' }, { id: 'a1' }] as Adventurer[]
    expect(stillHired(['a1', 'a2', 'a3'], roster)).toEqual(['a1', 'a3'])
  })
})
