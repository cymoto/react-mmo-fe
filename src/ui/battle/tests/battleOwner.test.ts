import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../../core/actions'
import { battleTargetOf, ownedAction } from '../battleOwner'

describe('battleTargetOf', () => {
  it('names the quest for a quest’s battle and the fight for a fight’s', () => {
    expect(battleTargetOf({ kind: 'quest', id: 'q3' })).toEqual({ quest: 'q3' })
    expect(battleTargetOf({ kind: 'fight', id: 'f2' })).toEqual({ fight: 'f2' })
    expect(battleTargetOf({ kind: 'boarding', id: 'n2' })).toEqual({ boarding: 'n2' })
    expect(battleTargetOf({ kind: 'aidBoarding', id: 'aid2' })).toEqual({ aidBoarding: 'aid2' })
  })
})

describe('ownedAction', () => {
  it('adds the battle it is for and the player to the command', () => {
    expect(ownedAction({ kind: 'quest', id: 'q3' }, { type: 'endTurn' })).toEqual({ type: 'endTurn', quest: 'q3', player: LOCAL_PLAYER })
    expect(ownedAction({ kind: 'fight', id: 'f2' }, { type: 'waitUnit', unit: 'a1' })).toEqual({ type: 'waitUnit', unit: 'a1', fight: 'f2', player: LOCAL_PLAYER })
  })
})
