import { describe, expect, it } from 'vitest'
import { moveShip } from '../movement'
import { findShip } from '../navalBattle'
import { runNavalCommand } from '../commands'
import { shownSideAfter, shownSideOf } from '../shownSide'
import { makeTestBattle, makeTestShip } from './testNaval'

/** Tiles from [x, y] pairs. */
const pathOf = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y }))

describe('the side a ship shows (its picture is drawn side-on, like the characters)', () => {
  it('is the side it last showed, when it has one', () => {
    expect(shownSideOf(makeTestShip({ id: 'p1', facing: 'up', shownSide: 'left' }))).toBe('left')
  })

  it('is its facing when a ship with no shown side yet (an older save) faces left or right', () => {
    expect(shownSideOf(makeTestShip({ id: 'p1', facing: 'left' }))).toBe('left')
    expect(shownSideOf(makeTestShip({ id: 'e1', side: 'enemy', facing: 'right' }))).toBe('right')
  })

  it('is right for the player and left for the pirates when it faces up or down and has none yet', () => {
    expect(shownSideOf(makeTestShip({ id: 'p1', facing: 'up' }))).toBe('right')
    expect(shownSideOf(makeTestShip({ id: 'e1', side: 'enemy', facing: 'down' }))).toBe('left')
  })

  it('turns to the way of the last left or right step of a course', () => {
    expect(shownSideAfter('right', pathOf([5, 5], [4, 5], [4, 4]))).toBe('left')
    expect(shownSideAfter('left', pathOf([5, 5], [5, 4], [6, 4], [6, 3]))).toBe('right')
  })

  it('stays the same on a course of only up and down steps', () => {
    expect(shownSideAfter('left', pathOf([5, 5], [5, 4], [5, 3]))).toBe('left')
  })
})

describe('sailing changes the side a ship shows', () => {
  it('flips it when it sails left', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up' })
    const battle = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [4, 5]))
    expect(findShip(battle, 'p1')!.shownSide).toBe('left')
  })

  it('keeps it when it sails up or down', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'left', shownSide: 'left' })
    const battle = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [5, 4], [5, 3]))
    expect(findShip(battle, 'p1')!.shownSide).toBe('left')
  })

  it('puts the side it showed in the sail event, so the screen can draw it that way until it glides', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up', shownSide: 'left' })
    const battle = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [6, 5]))
    expect(battle.events).toEqual([expect.objectContaining({ kind: 'sail', startSide: 'left' })])
  })

  it('goes back to the side it showed before when the sail is taken back', () => {
    const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up', shownSide: 'right' })
    const sailed = runNavalCommand(makeTestBattle([ship]), { kind: 'move', shipId: 'p1', path: pathOf([5, 5], [4, 5]) })
    expect(findShip(sailed, 'p1')!.shownSide).toBe('left')
    const undone = runNavalCommand(sailed, { kind: 'undoSail', shipId: 'p1' })
    expect(findShip(undone, 'p1')!.shownSide).toBe('right')
  })
})

describe('shownSideAfter with paths of no steps', () => {
  it('keeps the starting side for an empty path or a path of one tile', () => {
    expect(shownSideAfter('left', [])).toBe('left')
    expect(shownSideAfter('right', [{ x: 3, y: 3 }])).toBe('right')
  })
})
