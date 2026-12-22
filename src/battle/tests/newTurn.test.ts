import { describe, expect, it } from 'vitest'
import { ICE_WALL_TURNS } from '../../config/spells'
import { findUnit } from '../battleState'
import { mpRegen, startPlayerTurn } from '../newTurn'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

describe('mpRegen', () => {
  it('is half the resistance (Wisdom), rounded down', () => {
    expect(mpRegen(makeTestUnit({ resistance: 5 }))).toBe(2)
    expect(mpRegen(makeTestUnit({ resistance: 6 }))).toBe(3)
    expect(mpRegen(makeTestUnit({ resistance: 1 }))).toBe(0)
  })
})

describe('startPlayerTurn', () => {
  const tired = makeTestUnit({ id: 'a1', moved: true, acted: true, movedFrom: { x: 1, y: 1 }, mp: 2, maxMp: 10, resistance: 6 })
  const enemy = makeTestUnit({ id: 'e1', side: 'enemy', moved: true, acted: true, tile: { x: 5, y: 5 } })

  it('counts the turn up and logs it', () => {
    const next = startPlayerTurn(makeTestBattle([tired, enemy], { turn: 3 }))
    expect(next.turn).toBe(4)
    expect(next.log).toEqual(['Turn 4.'])
  })

  it('lets every adventurer walk and act again, with some MP back', () => {
    const next = startPlayerTurn(makeTestBattle([tired, enemy]))
    expect(findUnit(next, 'a1')).toMatchObject({ moved: false, acted: false, movedFrom: null, mp: 5 })
  })

  it('never gives back more MP than the most they can hold', () => {
    const nearlyFull = { ...tired, mp: 9 }
    expect(findUnit(startPlayerTurn(makeTestBattle([nearlyFull])), 'a1')!.mp).toBe(10)
  })

  it('leaves the enemies as they are, apart from wearing down Barriers and Haste', () => {
    const shielded = { ...enemy, barrierTurns: 2, hasteTurns: 1 }
    expect(findUnit(startPlayerTurn(makeTestBattle([tired, shielded])), 'e1')).toEqual({ ...shielded, barrierTurns: 1, hasteTurns: 0 })
  })

  it('melts ice whose time is up', () => {
    const tile = { x: 3, y: 3 }
    const battle = makeTestBattle([tired], { turn: ICE_WALL_TURNS, ice: [{ tile, meltsOnTurn: ICE_WALL_TURNS + 1 }] })
    battle.map = { ...battle.map, walls: [tile] }
    const next = startPlayerTurn(battle)
    expect(next.ice).toEqual([])
    expect(next.map.walls).toEqual([])
  })
})
