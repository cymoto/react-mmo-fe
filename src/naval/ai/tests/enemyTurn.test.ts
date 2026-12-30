import { describe, expect, it } from 'vitest'
import { distance } from '../../../battle/grid'
import { DEFAULT_SHIP_KIND } from '../../../config/naval'
import { SAILORS_TO_SAIL, SHIP_KINDS } from '../../../config/port'
import { runEnemyTurn } from '../enemyTurn'
import { findShip } from '../../navalBattle'
import { fixedDice, makeTestBattle, makeTestShip } from '../../tests/testNaval'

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
    expect(findShip(battle, 'p1')!.hull).toBeLessThan(player.maxHull)
    expect(battle.events.some((event) => event.kind === 'broadside')).toBe(true)
  })

  it('board a weaker ship beside them when the odds are good', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0, crew: 4 })
    const spare = makeTestShip({ id: 'p2', tile: { x: 1, y: 9 } })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 8, y: 5 }, facing: 'left', riflemen: 6, crew: SAILORS_TO_SAIL }) // just the one who steers: no gunners
    const battle = runEnemyTurn(makeTestBattle([player, spare, enemy]), fixedDice(0))
    // The fight on the player's deck starts, and waits for the player to play it out.
    expect(battle.boarding).toMatchObject({ boarderId: 'e1', targetId: 'p1', enemyShipsLeft: [] })
  })
})

describe('enemy ships with split turns', () => {
  it('fire what bears, then sail on to bring the other broadside to bear and fire that too', () => {
    // Facing up, player A sits off its port (west) side now, so it fires port from where it is,
    // then spends moves to bring its starboard guns round onto a player ship and fires those.
    const shipA = makeTestShip({ id: 'pA', tile: { x: 5, y: 5 }, riflemen: 0 })
    const shipB = makeTestShip({ id: 'pB', tile: { x: 11, y: 1 }, riflemen: 0 })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 8, y: 5 }, facing: 'up', riflemen: 0 })
    const battle = runEnemyTurn(makeTestBattle([shipA, shipB, enemy]), fixedDice(0))
    const shots = battle.events.flatMap((event) => (event.kind === 'broadside' ? [event] : []))
    expect(shots.map((shot) => shot.side)).toEqual(['port', 'starboard'])
    expect(shots[0]).toMatchObject({ from: enemy.tile, targetId: 'pA' })
    expect(shots[1].from).not.toEqual(enemy.tile)
    expect(findShip(battle, 'e1')!.movesUsed).toBeGreaterThan(0)
  })

  it('use the moves left after firing to close in', () => {
    // Facing left, its port side looks south, straight at the player: it fires from where it is,
    // then (nothing else to fire) sails closer with its moves.
    const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 6 }, riflemen: 0 })
    const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 5, y: 2 }, facing: 'left', riflemen: 0 })
    const battle = runEnemyTurn(makeTestBattle([player, enemy]), fixedDice(0))
    const shot = battle.events.find((event) => event.kind === 'broadside')
    expect(shot).toMatchObject({ from: enemy.tile })
    const after = findShip(battle, 'e1')!
    expect(after.movesUsed).toBeGreaterThan(0)
    expect(after.movesUsed).toBeLessThanOrEqual(SHIP_KINDS[DEFAULT_SHIP_KIND.enemy].move)
    expect(distance(after.tile, player.tile)).toBeLessThan(distance(enemy.tile, player.tile))
  })
})

describe('enemy turn edge cases', () => {
  it('a ship with only the sailor who steers (no gunners, no riflemen) still sails closer, and does nothing else', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 1, y: 1 } })
    const pilotOnly = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 14, y: 8 }, facing: 'left', crew: SAILORS_TO_SAIL, riflemen: 0 })
    const battle = runEnemyTurn(makeTestBattle([player, pilotOnly]), fixedDice(0))
    expect(distance(findShip(battle, 'e1')!.tile, player.tile)).toBeLessThan(distance(pilotOnly.tile, player.tile))
    // Its sailing is played back (a sail event); nothing else happened.
    expect(battle.events.every((event) => event.kind === 'sail')).toBe(true)
  })

  it('a ship with no crew at all stays where it is', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 1, y: 1 } })
    const empty = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 14, y: 8 }, facing: 'left', crew: 0, riflemen: 0 })
    const battle = runEnemyTurn(makeTestBattle([player, empty]), fixedDice(0))
    expect(findShip(battle, 'e1')!.tile).toEqual(empty.tile)
  })

  it('a boarding stops the enemy turn there, keeping the ships still to act for after the fight on deck', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0, crew: 4 })
    const first = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 }, facing: 'left', riflemen: 6, crew: SAILORS_TO_SAIL })
    const second = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 14, y: 0 }, facing: 'left' })
    const battle = runEnemyTurn(makeTestBattle([player, first, second]), fixedDice(0))
    expect(battle.boarding).toMatchObject({ boarderId: 'e1', targetId: 'p1', enemyShipsLeft: ['e2'] })
    // e2 hasn't sailed yet.
    expect(findShip(battle, 'e2')!.tile).toEqual(second.tile)
  })
})

describe('the enemy at a port raid', () => {
  // A beach wall down column 0, with a wall cannon on row 4.
  const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 4 }, facing: 'up', crew: 0, riflemen: 0 })

  it('turns its guns on a wall cannon when that is all that is left', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', kind: 'skirmisher', tile: { x: 4, y: 1 }, facing: 'left', riflemen: 0 })
    const battle = runEnemyTurn({ ...makeTestBattle([wall, pirate]), sea: { cols: 16, rows: 10, rocks: [], beach: true } }, fixedDice(0))
    expect(battle.events.some((event) => event.kind === 'broadside' && event.targetId === 'w1')).toBe(true)
  })

  it('never sails onto the beach', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', kind: 'skiff', tile: { x: 2, y: 8 }, facing: 'left', riflemen: 0, crew: 3 })
    const battle = runEnemyTurn({ ...makeTestBattle([wall, pirate]), sea: { cols: 16, rows: 10, rocks: [], beach: true } }, fixedDice(0))
    expect(findShip(battle, 'e1')!.tile.x).toBeGreaterThan(0)
  })

  it('fires only as many cannons as its crew can work (one sailor steers)', () => {
    const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0 })
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', kind: 'raider', tile: { x: 5, y: 2 }, facing: 'left', riflemen: 0, crew: 2 })
    const battle = runEnemyTurn(makeTestBattle([player, pirate]), fixedDice(0))
    const shots = battle.events.flatMap((event) => (event.kind === 'broadside' ? [event.cannons] : []))
    expect(shots).toEqual([1])
  })
})
