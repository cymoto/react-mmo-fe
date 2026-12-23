import { describe, expect, it } from 'vitest'
import { battleTargetOf } from '../battleOwner'

describe('battleTargetOf', () => {
  it('names the quest for a quest’s battle and the fight for a fight’s', () => {
    expect(battleTargetOf({ kind: 'quest', id: 'q3' })).toEqual({ quest: 'q3' })
    expect(battleTargetOf({ kind: 'fight', id: 'f2' })).toEqual({ fight: 'f2' })
  })
})
