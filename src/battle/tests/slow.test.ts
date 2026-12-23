/**
 * Slow (the ice drake's frost bite): a hit cuts the target's walk on its next turn.
 */
import { describe, expect, it } from 'vitest'
import { SLOW_MOVE_CUT, SLOW_TURNS } from '../../config/combat'
import { onHit } from '../abilities'
import { describeAbility } from '../abilities'
import { findUnit, moveTargets } from '../battleState'
import { currentMoveRange } from '../haste'
import { startPlayerTurn } from '../newTurn'
import { isSlowed, slowed, wearDownSlow } from '../slow'
import { enemyInfo } from '../unitInfo'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

const mira = (more = {}) => makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 1, y: 1 }, moveRange: 4, ...more })
const drake = makeTestUnit({ id: 'e1', name: 'Ice drake', side: 'enemy', tile: { x: 2, y: 1 }, ability: { kind: 'slow' } })

describe('the slow numbers', () => {
  it('cuts 2 tiles off the next turn', () => {
    expect(SLOW_MOVE_CUT).toBe(2)
    expect(SLOW_TURNS).toBe(1)
  })
})

describe('isSlowed', () => {
  it('is false with no slowTurns (an older saved battle) or 0, true above 0', () => {
    expect(isSlowed(mira())).toBe(false)
    expect(isSlowed(mira({ slowTurns: 0 }))).toBe(false)
    expect(isSlowed(mira({ slowTurns: 1 }))).toBe(true)
  })
})

describe('currentMoveRange while slowed', () => {
  it('is the usual move less the cut, never below 0', () => {
    expect(currentMoveRange(slowed(mira()))).toBe(4 - SLOW_MOVE_CUT)
    expect(currentMoveRange(slowed(mira({ moveRange: 1 })))).toBe(0)
  })

  it('makes fewer tiles reachable', () => {
    const battle = makeTestBattle([mira()])
    expect(moveTargets(battle, slowed(mira())).size).toBeLessThan(moveTargets(battle, mira()).size)
  })
})

describe('the frost bite', () => {
  it('slows the target it hits, and says so', () => {
    const after = onHit(makeTestBattle([mira(), drake]), drake, mira(), 3)
    expect(isSlowed(findUnit(after, 'a1')!)).toBe(true)
    expect(after.log).toEqual(['Mira is slowed by the frost!'])
  })

  it("doesn't slow a cart or door, or a unit the hit missed", () => {
    const cart = makeTestUnit({ id: 'cart', name: 'Cart', structure: 'cart', tile: { x: 1, y: 1 } })
    expect(isSlowed(findUnit(onHit(makeTestBattle([cart, drake]), drake, cart, 3), 'cart')!)).toBe(false)
    expect(isSlowed(findUnit(onHit(makeTestBattle([mira(), drake]), drake, mira(), 0), 'a1')!)).toBe(false)
  })

  it('describes itself for the Info tab and the popup', () => {
    expect(describeAbility({ kind: 'slow' })).toBe(`Frost bite: a hit also slows the target, who walks ${SLOW_MOVE_CUT} fewer tiles on their next turn`)
  })
})

describe('how long it lasts', () => {
  it('cuts the walk on your next turn only, then wears off', () => {
    // Bitten during the enemy turn...
    let battle = onHit(makeTestBattle([mira(), drake]), drake, mira(), 3)
    // ...so on your next turn Mira walks less...
    battle = startPlayerTurn(battle)
    expect(currentMoveRange(findUnit(battle, 'a1')!)).toBe(4 - SLOW_MOVE_CUT)
    // ...and the turn after that, she walks as usual again.
    battle = startPlayerTurn(battle)
    expect(currentMoveRange(findUnit(battle, 'a1')!)).toBe(4)
  })

  it("wearDownSlow leaves units that aren't slowed alone", () => {
    const plain = mira()
    expect(wearDownSlow([plain])[0]).toBe(plain)
  })
})

describe('the unit popup while slowed', () => {
  it('shows the cut walk and a Slowed line', () => {
    const lines = enemyInfo(slowed(mira())).battle
    expect(lines).toContainEqual({ label: 'Move', value: String(4 - SLOW_MOVE_CUT) })
    expect(lines.find((line) => line.label === 'Slowed')?.value).toBe(`-${SLOW_MOVE_CUT} move, 2 turns left`)
  })
})
