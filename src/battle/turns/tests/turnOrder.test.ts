import { describe, expect, it } from 'vitest'
import { enemyTurnOrder } from '../enemyPhase'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

describe('enemyTurnOrder', () => {
  it('lists the standing enemies in the order they act, leaving out the fallen and the party', () => {
    const battle = makeTestBattle([
      makeTestUnit({ id: 'a1' }),
      makeTestUnit({ id: 'e1', side: 'enemy' }),
      makeTestUnit({ id: 'e2', side: 'enemy', hp: 0 }),
      makeTestUnit({ id: 'boss', side: 'enemy' }),
    ])
    expect(enemyTurnOrder(battle)).toEqual(['e1', 'boss'])
  })
})
