import { describe, expect, it } from 'vitest'
import { confirmsByClick, cursorStep, cursorTileOn, firstCursor, shownCursorTile, type BoardCursor } from '../boardCursor'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

// testBattle's map is 8 columns by 6 rows.
const map = testBattle([]).map

describe('firstCursor', () => {
  it('starts hidden on the middle tile', () => {
    expect(firstCursor(map)).toEqual({ tile: { x: 4, y: 3 }, shown: false })
  })
})

describe('cursorStep', () => {
  it('moves one tile that way', () => {
    expect(cursorStep({ x: 2, y: 2 }, 'right', map)).toEqual({ x: 3, y: 2 })
    expect(cursorStep({ x: 2, y: 2 }, 'up', map)).toEqual({ x: 2, y: 1 })
  })

  it("stops at the board's edges", () => {
    expect(cursorStep({ x: 0, y: 2 }, 'left', map)).toEqual({ x: 0, y: 2 })
    expect(cursorStep({ x: 7, y: 5 }, 'down', map)).toEqual({ x: 7, y: 5 })
  })
})

describe('cursorTileOn', () => {
  it('keeps a tile on the board, and swaps one off it for the middle tile', () => {
    expect(cursorTileOn(map, { x: 1, y: 2 })).toEqual({ x: 1, y: 2 })
    expect(cursorTileOn(map, { x: 9, y: 2 })).toEqual({ x: 4, y: 3 })
  })
})

describe('confirmsByClick', () => {
  const ready = testUnit({ id: 'ready', tile: { x: 1, y: 1 } })
  const done = testUnit({ id: 'done', tile: { x: 2, y: 1 }, moved: true, acted: true })
  const enemy = testEnemy({ tile: { x: 3, y: 1 } })
  const door = testUnit({ id: 'door-1', kind: 'door', structure: 'door', tile: { x: 4, y: 1 }, acted: true })
  const battle = testBattle([ready, done, enemy, door])

  it('works like a click on an adventurer who can still move (it picks them)', () => {
    expect(confirmsByClick(battle, ready.tile)).toBe(true)
  })

  it('works like a click on an enemy, cart or door (it shows their info)', () => {
    expect(confirmsByClick(battle, enemy.tile)).toBe(true)
    expect(confirmsByClick(battle, door.tile)).toBe(true)
  })

  it("doesn't on an empty tile or an adventurer who is done (Enter picks the first one ready instead)", () => {
    expect(confirmsByClick(battle, { x: 6, y: 4 })).toBe(false)
    expect(confirmsByClick(battle, done.tile)).toBe(false)
  })
})

describe('shownCursorTile', () => {
  const shown: BoardCursor = { tile: { x: 2, y: 2 }, shown: true }
  const hidden: BoardCursor = { ...shown, shown: false }

  it("is the cursor's tile while nobody is picked", () => {
    expect(shownCursorTile({ kind: 'idle' }, shown, map)).toEqual({ x: 2, y: 2 })
  })

  it('is the target while picking who an attack or spell is for', () => {
    expect(shownCursorTile({ kind: 'targeting', unit: 'a1', move: 'attack', hover: { x: 5, y: 1 } }, shown, map)).toEqual({ x: 5, y: 1 })
    expect(shownCursorTile({ kind: 'targeting', unit: 'a1', move: 'attack' }, shown, map)).toBeNull()
  })

  it('is hidden while walking or in the menu', () => {
    expect(shownCursorTile({ kind: 'moving', unit: 'a1', path: [{ x: 0, y: 0 }] }, shown, map)).toBeNull()
    expect(shownCursorTile({ kind: 'acting', unit: 'a1', hover: { x: 1, y: 1 } }, shown, map)).toBeNull()
  })

  it('is hidden until a key is pressed (the mouse hides it again)', () => {
    expect(shownCursorTile({ kind: 'idle' }, hidden, map)).toBeNull()
    expect(shownCursorTile({ kind: 'targeting', unit: 'a1', move: 'attack', hover: { x: 5, y: 1 } }, hidden, map)).toBeNull()
  })

  it('goes back to the middle when its tile is off a smaller board', () => {
    expect(shownCursorTile({ kind: 'idle' }, { tile: { x: 30, y: 20 }, shown: true }, map)).toEqual({ x: 4, y: 3 })
  })
})
