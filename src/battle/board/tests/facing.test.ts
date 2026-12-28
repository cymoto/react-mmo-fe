/**
 * Facing: which way (left or right) a unit looks on the battle board.
 * Heroes start facing right and enemies left; a walk turns a unit the way it went
 * across the board, and an attack or spell turns it toward whoever (or wherever) it aims at.
 * Going straight up or down keeps the facing it had.
 */
import { describe, expect, it } from 'vitest'
import { findUnit } from '../../battleState'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'
import { facingAfterMove, facingOf, startingFacing, turnToward, withFacingToward } from '../facing'

describe('startingFacing', () => {
  it('is right for the party and left for the enemies', () => {
    expect(startingFacing('party')).toBe('right')
    expect(startingFacing('enemy')).toBe('left')
  })
})

describe('facingOf', () => {
  it('uses the starting facing when the unit has none yet (a new battle, or one saved before facing)', () => {
    expect(facingOf(makeTestUnit({ side: 'party' }))).toBe('right')
    expect(facingOf(makeTestUnit({ side: 'enemy' }))).toBe('left')
  })

  it('uses the facing the unit has', () => {
    expect(facingOf(makeTestUnit({ side: 'party', facing: 'left' }))).toBe('left')
  })
})

describe('facingAfterMove', () => {
  it('faces right after going right, and left after going left', () => {
    expect(facingAfterMove('left', { x: 1, y: 1 }, { x: 3, y: 0 })).toBe('right')
    expect(facingAfterMove('right', { x: 3, y: 1 }, { x: 2, y: 4 })).toBe('left')
  })

  it('keeps the facing it had after going straight up or down (or not moving)', () => {
    expect(facingAfterMove('left', { x: 2, y: 1 }, { x: 2, y: 4 })).toBe('left')
    expect(facingAfterMove('right', { x: 2, y: 4 }, { x: 2, y: 1 })).toBe('right')
    expect(facingAfterMove('right', { x: 2, y: 2 }, { x: 2, y: 2 })).toBe('right')
  })
})

describe('withFacingToward', () => {
  it('turns an enemy toward a tile to its right', () => {
    const enemy = makeTestUnit({ side: 'enemy', tile: { x: 1, y: 1 } })
    expect(withFacingToward(enemy, { x: 4, y: 1 }).facing).toBe('right')
  })

  it('gives back the same unit when nothing turns', () => {
    const enemy = makeTestUnit({ side: 'enemy', tile: { x: 1, y: 1 } })
    expect(withFacingToward(enemy, { x: 0, y: 3 })).toBe(enemy)
  })
})

describe('turnToward', () => {
  const hero = makeTestUnit({ id: 'a1', side: 'party', tile: { x: 4, y: 2 } })

  it('turns the unit toward a tile to its left', () => {
    const turned = turnToward(makeTestBattle([hero]), 'a1', { x: 1, y: 2 })
    expect(findUnit(turned, 'a1')!.facing).toBe('left')
  })

  it('keeps the facing when the tile is straight above or below', () => {
    const leftFacing = { ...hero, facing: 'left' as const }
    const turned = turnToward(makeTestBattle([leftFacing]), 'a1', { x: 4, y: 0 })
    expect(findUnit(turned, 'a1')!.facing).toBe('left')
  })

  it('gives back the same battle when the unit already faces that way', () => {
    const battle = makeTestBattle([hero])
    expect(turnToward(battle, 'a1', { x: 6, y: 2 })).toBe(battle)
  })

  it('never turns a structure (a cart or a door)', () => {
    const cart = makeTestUnit({ id: 'c1', side: 'party', structure: 'cart', tile: { x: 4, y: 2 } })
    const battle = makeTestBattle([cart])
    expect(turnToward(battle, 'c1', { x: 0, y: 2 })).toBe(battle)
  })
})
