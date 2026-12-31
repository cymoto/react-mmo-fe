import { describe, expect, it } from 'vitest'
import { ICE_WALL_TURNS } from '../../../config/spells'
import { findUnit } from '../../battleState'
import { mpRegen, startPlayerTurn } from '../newTurn'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

describe('mpRegen', () => {
  // Half the resistance (Wisdom), rounded down.
  it.each([
    [5, 2],
    [6, 3],
    [1, 0],
  ])('is %i Wisdom -> %i MP a turn', (resistance, mp) => {
    expect(mpRegen(makeTestUnit({ resistance }))).toBe(mp)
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

  it('counts a Dash wait down by one, and drops it once it is over', () => {
    const waiting = { ...tired, uniqueHeroId: 'noelani' as const, dashWait: 2 }
    expect(findUnit(startPlayerTurn(makeTestBattle([waiting])), 'a1')!.dashWait).toBe(1)
    const almost = { ...waiting, dashWait: 1 }
    expect(findUnit(startPlayerTurn(makeTestBattle([almost])), 'a1')!.dashWait).toBeUndefined()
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

describe('startPlayerTurn edge cases', () => {
  it('also wears down slow and Determination', () => {
    const hero = makeTestUnit({ id: 'a1', slowTurns: 2, determinationTurns: 2 })
    expect(findUnit(startPlayerTurn(makeTestBattle([hero])), 'a1')).toMatchObject({ slowTurns: 1, determinationTurns: 1 })
  })

  it('readies troops too, but not a cart or door (they never act)', () => {
    const troop = makeTestUnit({ id: 't1', kind: 'troop', moved: true, acted: true, tile: { x: 1, y: 0 } })
    const cart = makeTestUnit({ id: 'c1', structure: 'cart', moved: true, acted: true, tile: { x: 2, y: 0 } })
    const next = startPlayerTurn(makeTestBattle([troop, cart]))
    expect(findUnit(next, 't1')).toMatchObject({ moved: false, acted: false })
    expect(findUnit(next, 'c1')).toEqual(cart)
  })

  it('poison bites after the "Turn N." line, and can lose the battle on the spot', () => {
    const last = makeTestUnit({ id: 'a1', name: 'Mira', hp: 1, poisonTurns: 2 })
    const enemy = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 5, y: 5 } })
    const next = startPlayerTurn(makeTestBattle([last, enemy], { turn: 1 }))
    expect(next.log).toEqual(['Turn 2.', 'Mira takes 1 poison damage.', 'Mira falls.'])
    expect(next.result).toBe('lost')
  })

  it("doesn't touch a poisoned enemy (it hurts on the enemy turn)", () => {
    const enemy = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 5, y: 5 }, poisonTurns: 2 })
    expect(findUnit(startPlayerTurn(makeTestBattle([makeTestUnit(), enemy])), 'e1')).toMatchObject({ hp: 20, poisonTurns: 2 })
  })
})
