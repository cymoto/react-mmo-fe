import { describe, expect, it } from 'vitest'
import { distance } from '../../battle/grid'
import { SHIP_HULL } from '../../config/naval'
import { runEnemyTurn } from '../enemyTurn'
import { findShip } from '../navalBattle'
import { fixedDice, makeTestBattle, makeTestShip } from './testNaval'

describe('the enemy ships', () => {
  it('sail toward the nearest player ship when nothing is in reach', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 1, y: 1 } })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 14, y: 8 }, facing: 'left' })
    const battle = runEnemyTurn(makeTestBattle([player, enemy]), fixedDice(0.5))
    expect(distance(findShip(battle, 'e1')!.tile, player.tile)).toBe(distance(enemy.tile, player.tile) - 4)
  })

  it('turn a side to a player ship and fire a broadside', () => {
    // Facing left with the player 3 rows down and 2 columns over: a short course puts it beside the player.
    const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0, crew: 8 })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 9, y: 2 }, facing: 'left', riflemen: 0 })
    const battle = runEnemyTurn(makeTestBattle([player, enemy]), fixedDice(0))
    expect(findShip(battle, 'p1')!.hull).toBeLessThan(SHIP_HULL)
    expect(battle.events.some((event) => event.kind === 'broadside')).toBe(true)
  })

  it('board a weaker ship beside them when the odds are good', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0, crew: 4 })
    const spare = makeTestShip({ id: 'p2', tile: { x: 1, y: 9 } })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 8, y: 5 }, facing: 'left', riflemen: 6, crew: 0 })
    const battle = runEnemyTurn(makeTestBattle([player, spare, enemy]), fixedDice(0))
    expect(findShip(battle, 'p1')?.side).toBe('enemy')
  })
})
