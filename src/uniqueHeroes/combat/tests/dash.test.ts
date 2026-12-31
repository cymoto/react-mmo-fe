/**
 * Noelani's Dash (see dash.ts): straight up, down, left or right, up to 6 tiles, through enemies and
 * over lakes but not through mountains, landing only on a free tile. It hurts nobody, she can
 * still shoot after it, and then it waits 3 of her turns before she can use it again (n).
 */
import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../../config/uniqueHeroes'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../../battle/battleState'
import { tileKey, type BattleMap } from '../../../battle/grid'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { cancelMove, moveUnit, shootPistolAt } from '../../../battle/turns/playerTurn'
import { startPlayerTurn } from '../../../battle/turns/newTurn'
import { canDash, dashLandings, dashTo } from '../dash'

const DASH = UNIQUE_HEROES.noelani.dash
const dice = () => new SeededDice(7)

// A long open map, so a full Dash fits.
const openMap = (changes: Partial<BattleMap> = {}): BattleMap => ({ cols: 12, rows: 9, walls: [], lakes: [], forests: [], ...changes })
const noelani = makeTestUnit({ id: 'noelani', name: 'Noelani', uniqueHeroId: 'noelani', tile: { x: 0, y: 4 }, agility: 0 })
const friend = makeTestUnit({ id: 'a2', name: 'Friend', tile: { x: 11, y: 8 } })
const bandit = (id: string, x: number, y: number) => makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, hp: 30, maxHp: 30, noDodge: true })

/** The landing tiles as keys like "3,4", for easy checks. */
const landingKeys = (battle: ReturnType<typeof makeTestBattle>) => new Set(dashLandings(battle, findUnit(battle, 'noelani')!).map(tileKey))

describe('where she can dash to', () => {
  it('any free tile in a straight line, up to the Dash’s most tiles, never diagonally', () => {
    const keys = landingKeys(makeTestBattle([noelani, friend], { map: openMap() }))
    expect(keys.has(tileKey({ x: DASH.maxTiles, y: 4 }))).toBe(true)
    expect(keys.has(tileKey({ x: DASH.maxTiles + 1, y: 4 }))).toBe(false)
    expect(keys.has(tileKey({ x: 0, y: 0 }))).toBe(true)
    expect(keys.has(tileKey({ x: 0, y: 8 }))).toBe(true)
    expect(keys.has(tileKey({ x: 1, y: 3 }))).toBe(false)
    expect(keys.has(tileKey(noelani.tile))).toBe(false)
  })

  it('through enemies and over lakes, but not onto them', () => {
    const map = openMap({ lakes: [{ x: 2, y: 4 }] })
    const keys = landingKeys(makeTestBattle([noelani, friend, bandit('e', 1, 4)], { map }))
    expect(keys.has(tileKey({ x: 1, y: 4 }))).toBe(false)
    expect(keys.has(tileKey({ x: 2, y: 4 }))).toBe(false)
    expect(keys.has(tileKey({ x: 3, y: 4 }))).toBe(true)
  })

  it('not through a mountain', () => {
    const keys = landingKeys(makeTestBattle([noelani, friend], { map: openMap({ walls: [{ x: 2, y: 4 }] }) }))
    expect(keys.has(tileKey({ x: 1, y: 4 }))).toBe(true)
    expect(keys.has(tileKey({ x: 3, y: 4 }))).toBe(false)
  })

  it('only for a unit with Dash', () => {
    const battle = makeTestBattle([{ ...noelani, uniqueHeroId: undefined }, friend], { map: openMap() })
    expect(dashLandings(battle, findUnit(battle, 'noelani')!)).toEqual([])
    expect(canDash(battle, findUnit(battle, 'noelani')!)).toBe(false)
  })
})

describe('dashing', () => {
  it('moves her past the enemy without hurting it, and she can still shoot', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 4)], { map: openMap() })
    const dashed = dashTo(battle, 'noelani', { x: 5, y: 4 }, dice())
    expect(findUnit(dashed, 'noelani')!.tile).toEqual({ x: 5, y: 4 })
    expect(findUnit(dashed, 'e')!.hp).toBe(30)
    expect(findUnit(dashed, 'noelani')!.acted).toBe(false)
    const shot = shootPistolAt(dashed, 'noelani', 'e', dice())
    expect(findUnit(shot, 'e')!.hp).toBeLessThan(30)
  })

  it('turns her the way she dashed', () => {
    const battle = makeTestBattle([{ ...noelani, tile: { x: 8, y: 4 }, facing: 'right' }, friend], { map: openMap() })
    expect(findUnit(dashTo(battle, 'noelani', { x: 3, y: 4 }, dice()), 'noelani')!.facing).toBe('left')
  })

  it('locks in the walk she made before it, and leaves her the rest of her move', () => {
    const battle = makeTestBattle([noelani, friend], { map: openMap() })
    const walked = moveUnit(battle, 'noelani', { x: 0, y: 3 })
    const dashed = dashTo(walked, 'noelani', { x: 5, y: 3 }, dice())
    expect(findUnit(cancelMove(dashed, 'noelani'), 'noelani')!.tile).toEqual({ x: 5, y: 3 })
    // One step walked of three: two are left.
    const walkedOn = moveUnit(dashed, 'noelani', { x: 7, y: 3 })
    expect(findUnit(walkedOn, 'noelani')!.tile).toEqual({ x: 7, y: 3 })
  })

  it('is refused onto a tile that isn’t a landing', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 4)], { map: openMap() })
    expect(dashTo(battle, 'noelani', { x: 2, y: 4 }, dice())).toBe(battle)
    expect(dashTo(battle, 'noelani', { x: 2, y: 3 }, dice())).toBe(battle)
    expect(dashTo(battle, 'noelani', { x: DASH.maxTiles + 1, y: 4 }, dice())).toBe(battle)
  })

})

describe('waiting between Dashes (n: once every 3 turns)', () => {
  /** The battle after `turns` more of your turns have started (each one counts her wait down). */
  const turnsLater = (battle: ReturnType<typeof makeTestBattle>, turns: number) => {
    let later = battle
    for (let turn = 0; turn < turns; turn++) later = startPlayerTurn(later)
    return later
  }
  const her = (battle: ReturnType<typeof makeTestBattle>) => findUnit(battle, 'noelani')!

  it('lets her dash only once, then not again this turn', () => {
    const battle = makeTestBattle([noelani, friend], { map: openMap() })
    const once = dashTo(battle, 'noelani', { x: 4, y: 4 }, dice())
    expect(her(once).tile).toEqual({ x: 4, y: 4 })
    expect(canDash(once, her(once))).toBe(false)
    expect(dashTo(once, 'noelani', { x: 4, y: 0 }, dice())).toBe(once)
  })

  it('keeps the wait on her unit, so a battle saved mid-fight keeps it', () => {
    const once = dashTo(makeTestBattle([noelani, friend], { map: openMap() }), 'noelani', { x: 4, y: 4 }, dice())
    expect(her(once).dashWait).toBe(DASH.cooldownTurns)
    const reloaded = JSON.parse(JSON.stringify(once)) as typeof once
    expect(canDash(reloaded, her(reloaded))).toBe(false)
  })

  it('is back after 3 of her turns: dashed on turn 1, ready again on turn 4', () => {
    expect(DASH.cooldownTurns).toBe(3)
    const once = dashTo(makeTestBattle([noelani, friend], { map: openMap(), turn: 1 }), 'noelani', { x: 4, y: 4 }, dice())
    expect(canDash(turnsLater(once, 1), her(turnsLater(once, 1)))).toBe(false)
    expect(canDash(turnsLater(once, 2), her(turnsLater(once, 2)))).toBe(false)
    const turnFour = turnsLater(once, 3)
    expect(turnFour.turn).toBe(4)
    expect(canDash(turnFour, her(turnFour))).toBe(true)
    expect(her(turnFour).dashWait).toBeUndefined()
  })

  it('leaves her free to shoot and walk on after a Dash, though Dash itself is waiting', () => {
    const once = dashTo(makeTestBattle([noelani, friend, bandit('e', 6, 4)], { map: openMap() }), 'noelani', { x: 4, y: 4 }, dice())
    expect(her(once).acted).toBe(false)
    expect(findUnit(shootPistolAt(once, 'noelani', 'e', dice()), 'e')!.hp).toBeLessThan(30)
  })
})
