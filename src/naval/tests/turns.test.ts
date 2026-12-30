import { describe, expect, it } from 'vitest'
import { distance } from '../../battle/grid'
import { SAILORS_TO_SAIL } from '../../config/port'
import { findShip } from '../navalBattle'
import { endPlayerTurn } from '../turns'
import { runBoardingCommand } from '../boarding/boardingBattle'
import { withResult } from '../../battle/battleState'
import type { BattleCommand } from '../../core/battleCommands'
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

describe('a boarding on the enemy turn', () => {
  // The player's only ship has no riflemen and no captain, so only its 4 sailors defend its deck.
  const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0, crew: 4 })
  const boarder = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 }, facing: 'left', riflemen: 6, crew: SAILORS_TO_SAIL })
  const other = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 14, y: 0 }, facing: 'left', riflemen: 0 })
  const spare = makeTestShip({ id: 'p2', tile: { x: 1, y: 9 }, riflemen: 0 })

  /** A deck command that knocks out everyone on one side. */
  const allFall = (side: 'party' | 'enemy'): BattleCommand => (deck) =>
    withResult({ ...deck, units: deck.units.map((unit) => (unit.side === side ? { ...unit, hp: 0 } : unit)) })

  it('waits for the fight on deck, then the rest of the enemy fleet moves and your next turn starts', () => {
    const paused = endPlayerTurn(makeTestBattle([player, spare, boarder, other]), fixedDice(0))
    expect(paused.boarding).toBeTruthy()
    expect(paused.turn).toBe(1)
    expect(endPlayerTurn(paused, fixedDice(0))).toBe(paused)
    const after = runBoardingCommand(paused, allFall('enemy'))
    expect(after.boarding).toBeNull()
    expect(after.turn).toBe(2)
    // e2 took its turn after the fight: it sailed in.
    expect(findShip(after, 'e2')!.tile).not.toEqual(other.tile)
  })

  it('taking the last player ship by boarding loses you the battle', () => {
    const paused = endPlayerTurn(makeTestBattle([player, boarder, other]), fixedDice(0))
    const after = runBoardingCommand(paused, allFall('party'))
    expect(findShip(after, 'p1')?.side).toBe('enemy')
    expect(after.result).toBe('lost')
  })
})
