import { describe, expect, it } from 'vitest'
import { ICE_WALL_TURNS } from '../../../config/spells'
import { SeededDice } from '../../../core/random'
import { aimTiles, canCastAt, hitTiles } from '../aimedSpells'
import { findUnit } from '../../battleState'
import { hasLineOfSight, isWall } from '../../grid'
import { iceTilesFor, isIce, meltIce, raiseIce } from '../iceWall'
import { castSpellAt, endTurn } from '../../turns/playerTurn'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mage = makeTestUnit({ id: 'a1', name: 'Ada', tile: { x: 1, y: 2 }, mp: 10, maxMp: 10, spells: ['ice-wall'] })
const knight = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 0 }, acted: true })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 7, y: 2 } })

describe('Ice Wall', () => {
  it('makes a wall of 3 ice tiles across the way from the caster', () => {
    const battle = makeTestBattle([mage, knight, skeleton])
    // Aimed to the right of the caster, so the wall stands up and down.
    expect(iceTilesFor(battle, mage, { x: 3, y: 2 })).toEqual([
      { x: 3, y: 1 },
      { x: 3, y: 2 },
      { x: 3, y: 3 },
    ])
    expect(hitTiles(battle, mage, 'ice-wall', { x: 3, y: 2 })).toHaveLength(3)
  })

  it('leaves out tiles with someone standing on them, mountains and lakes', () => {
    const battle = makeTestBattle([mage, knight, { ...skeleton, tile: { x: 3, y: 1 } }], { map: { cols: 8, rows: 6, walls: [], lakes: [{ x: 3, y: 3 }], forests: [] } })
    expect(iceTilesFor(battle, mage, { x: 3, y: 2 })).toEqual([{ x: 3, y: 2 }])
  })

  it('can only be aimed at an empty tile in range', () => {
    const battle = makeTestBattle([mage, knight, skeleton])
    expect(canCastAt(battle, mage, 'ice-wall', { x: 3, y: 2 })).toBe(true)
    expect(canCastAt(battle, mage, 'ice-wall', { x: 7, y: 2 })).toBe(false)
    expect(aimTiles(battle, mage, 'ice-wall').some((tile) => tile.x === 1 && tile.y === 2)).toBe(false)
  })

  it('blocks walking and shots like a mountain, and costs MP', () => {
    const battle = castSpellAt(makeTestBattle([mage, knight, skeleton]), 'a1', 'ice-wall', { x: 3, y: 2 }, new SeededDice(1))
    expect(isWall(battle.map, { x: 3, y: 2 })).toBe(true)
    expect(hasLineOfSight(battle.map, { x: 1, y: 2 }, { x: 7, y: 2 })).toBe(false)
    expect(findUnit(battle, 'a1')!.mp).toBeLessThan(10)
    expect(battle.log).toContain('Ada casts Ice Wall, raising a wall of ice.')
  })

  it(`melts after ${ICE_WALL_TURNS} enemy turns`, () => {
    let battle = castSpellAt(makeTestBattle([mage, knight, skeleton]), 'a1', 'ice-wall', { x: 3, y: 2 }, new SeededDice(1))
    for (let turn = 1; turn < ICE_WALL_TURNS; turn++) {
      expect(isWall(battle.map, { x: 3, y: 2 })).toBe(true)
      battle = endTurn(battle, new SeededDice(turn))
    }
    expect(isWall(battle.map, { x: 3, y: 2 })).toBe(false)
    expect(battle.ice).toEqual([])
  })

  it('never melts a real mountain', () => {
    const map = { cols: 8, rows: 6, walls: [{ x: 5, y: 5 }], lakes: [], forests: [] }
    let battle = castSpellAt(makeTestBattle([mage, knight, skeleton], { map }), 'a1', 'ice-wall', { x: 3, y: 2 }, new SeededDice(1))
    for (let turn = 1; turn <= ICE_WALL_TURNS; turn++) battle = endTurn(battle, new SeededDice(turn))
    expect(isWall(battle.map, { x: 5, y: 5 })).toBe(true)
  })
})

describe('raiseIce, isIce and meltIce', () => {
  const mountain = { x: 4, y: 0 }
  const iceTile = { x: 3, y: 3 }
  const battle = makeTestBattle([], { turn: 2 })
  battle.map = { ...battle.map, walls: [mountain] }

  it('turns tiles into walls that remember they are ice, melting ICE_WALL_TURNS turns on', () => {
    const iced = raiseIce(battle, [iceTile])
    expect(iced.map.walls).toEqual([mountain, iceTile])
    expect(iced.ice).toEqual([{ tile: iceTile, meltsOnTurn: 2 + ICE_WALL_TURNS }])
    expect(isIce(iced, iceTile)).toBe(true)
    expect(isIce(iced, mountain)).toBe(false)
  })

  it('melts only ice whose turn has come, and never a real mountain', () => {
    const iced = raiseIce(battle, [iceTile])
    expect(meltIce(iced)).toBe(iced)
    const later = meltIce({ ...iced, turn: 2 + ICE_WALL_TURNS })
    expect(later.map.walls).toEqual([mountain])
    expect(later.ice).toEqual([])
  })
})
