import { describe, expect, it } from 'vitest'
import { distance } from '../../battle/grid'
import { SAILORS_TO_SAIL } from '../../config/port'
import { findShip } from '../navalBattle'
import { endPlayerTurn } from '../turns'
import { fixedDice, makeTestBattle, makeTestShip } from './testNaval'

describe('ending the turn', () => {
  it("runs the enemy's turn, then gives every player ship its moves and shots back", () => {
    const tired = makeTestShip({ id: 'p1', tile: { x: 1, y: 5 }, movesUsed: 4, firedPort: true, riflesFired: true })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 14, y: 5 }, facing: 'left' })
    const battle = endPlayerTurn(makeTestBattle([tired, enemy]), fixedDice(0.5))
    expect(battle.turn).toBe(2)
    expect(findShip(battle, 'p1')).toMatchObject({ movesUsed: 0, firedPort: false, riflesFired: false })
    // The enemy sailed closer.
    expect(distance(findShip(battle, 'e1')!.tile, tired.tile)).toBeLessThan(13)
  })

  it("lets a ship that fired its rifles on its own turn shoot back on the enemy's turn", () => {
    // The enemy sits close with riflemen; the player ship fired its rifles this turn.
    const fired = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'right', riflesFired: true, riflemen: 4 })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 7, y: 2 }, facing: 'left', riflemen: 4, crew: SAILORS_TO_SAIL }) // just the one who steers: no gunners
    const battle = endPlayerTurn(makeTestBattle([fired, enemy]), fixedDice(0.99))
    const volley = battle.events.find((event) => event.kind === 'rifles')
    expect(volley).toMatchObject({ shipId: 'e1', reply: { shots: 4 } })
  })

  it('does nothing once the battle is over', () => {
    const over = { ...makeTestBattle([makeTestShip({ id: 'p1' })]), result: 'won' as const }
    expect(endPlayerTurn(over, fixedDice(0))).toBe(over)
  })

  it('can be lost on the enemy turn', () => {
    const wreck = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up', hull: 1 })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 5, y: 2 }, facing: 'right' })
    const battle = endPlayerTurn(makeTestBattle([wreck, enemy]), fixedDice(0))
    expect(findShip(battle, 'p1')).toBeUndefined()
    expect(battle.result).toBe('lost')
    expect(findShip(battle, 'e1')?.hull).toBe(enemy.maxHull)
  })
})
