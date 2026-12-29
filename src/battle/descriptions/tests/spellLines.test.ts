import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../tests/testUnit'
import { spellLine } from '../spellLines'

describe('spellLine', () => {
  it('gives the name, school and cost of a spell the unit can cast', () => {
    expect(spellLine('heal', makeTestUnit({ spells: ['heal'] }))).toEqual({ id: 'heal', name: 'Heal', school: 'miracle', cost: '3 Divinity', canCast: true, note: '' })
  })

  it('says how much Agility a learned spell the unit cannot cast needs', () => {
    expect(spellLine('firebolt', makeTestUnit({ spells: [] }))).toMatchObject({ canCast: false, note: 'Needs 3 Agility to cast' })
  })

  it('notes a spell cast weakly without the focus weapon in hand', () => {
    expect(spellLine('firebolt', makeTestUnit({ spells: ['firebolt'], weakSchools: ['spell'] })).note).toBe('25% strength: no Oak staff in hand')
  })
})
