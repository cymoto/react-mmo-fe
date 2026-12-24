/**
 * Slow (the ice drake's frost bite): a hit cuts the target's walk on its next turn.
 */
import { describe, expect, it } from 'vitest'
import { SLOW_MOVE_CUT, SLOW_TURNS } from '../../../config/combat'
import { onHit } from '../../abilities/onHit'
import { describeAbility } from '../../descriptions/abilityText'
import { findUnit, moveTargets } from '../../battleState'
import { currentMoveRange } from '../haste'
import { startPlayerTurn } from '../../turns/newTurn'
import { isSlowed, slowed, slowMoveCut, wearDownSlow } from '../slow'
import { enemyInfo } from '../../descriptions/unitInfo'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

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

describe('slow edge cases', () => {
  it("doesn't stack: a second bite only starts it over", () => {
    expect(slowed(slowed(mira())).slowTurns).toBe(SLOW_TURNS + 1)
    expect(slowed(mira({ slowTurns: 1 })).slowTurns).toBe(SLOW_TURNS + 1)
  })

  it('cuts nothing when not slowed', () => {
    expect(slowMoveCut(mira())).toBe(0)
    expect(slowMoveCut(slowed(mira()))).toBe(SLOW_MOVE_CUT)
  })

  it('counts down by one each time, and stops at 0', () => {
    const [once] = wearDownSlow([slowed(mira())])
    expect(once.slowTurns).toBe(SLOW_TURNS)
    const [twice] = wearDownSlow([once])
    expect(twice.slowTurns).toBe(0)
    expect(wearDownSlow([twice])[0]).toBe(twice)
  })

  it("doesn't slow a target the bite made fall", () => {
    const fallen = mira({ hp: 0 })
    const battle = makeTestBattle([fallen, drake])
    expect(onHit(battle, drake, fallen, 3)).toBe(battle)
  })

  it('wears off an enemy too, at the start of your turn', () => {
    const after = startPlayerTurn(makeTestBattle([mira({ tile: { x: 0, y: 0 } }), { ...drake, tile: { x: 7, y: 5 }, slowTurns: 1 }]))
    expect(isSlowed(findUnit(after, 'e1')!)).toBe(false)
  })
})
