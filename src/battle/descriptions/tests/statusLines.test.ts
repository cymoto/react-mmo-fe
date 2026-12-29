import { describe, expect, it } from 'vitest'
import { HASTE_MOVE } from '../../../config/spells'
import { makeTestUnit } from '../../tests/testUnit'
import { statusEffectLines } from '../statusLines'

describe('statusEffectLines', () => {
  it('is empty for a unit with no lasting effects', () => {
    expect(statusEffectLines(makeTestUnit())).toEqual([])
  })

  it('says what Haste does and how many turns it has left', () => {
    expect(statusEffectLines(makeTestUnit({ hasteTurns: 2 }))).toEqual([{ label: 'Haste', value: `+${HASTE_MOVE} move, 2 turns left` }])
  })

  it('says "1 turn" for the last turn', () => {
    expect(statusEffectLines(makeTestUnit({ hasteTurns: 1 }))[0].value).toContain('1 turn left')
  })
})
