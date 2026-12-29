import { describe, expect, it } from 'vitest'
import { isFlipped, isLyingAlly, partyIndexOf, unitBox, unitClasses, unitsOnBoard } from '../unitLook'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import { MAP_COLS, MAP_ROWS } from '../../../../config/terrain'
import { AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS } from '../../../../config/fights'

describe('who is drawn on the board', () => {
  it('draws the living and a fallen ally lying alone, but not a fallen enemy', () => {
    const living = testUnit()
    const lying = testUnit({ id: 'a2', hp: 0, tile: { x: 3, y: 3 } })
    const deadEnemy = testEnemy({ hp: 0, tile: { x: 4, y: 4 } })
    const battle = testBattle([living, lying, deadEnemy])
    expect(isLyingAlly(battle, lying)).toBe(true)
    expect(unitsOnBoard(battle)).toEqual([living, lying])
  })

  it('hides a fallen ally once someone stands on their tile', () => {
    const lying = testUnit({ id: 'a2', hp: 0, tile: { x: 3, y: 3 } })
    const standing = testEnemy({ tile: { x: 3, y: 3 } })
    expect(isLyingAlly(testBattle([lying, standing]), lying)).toBe(false)
  })
})

describe('partyIndexOf', () => {
  it('counts only adventurers, in the order they are listed', () => {
    const battle = testBattle([testUnit({ id: 'a1' }), testEnemy(), testUnit({ id: 'a2' })])
    expect(partyIndexOf(battle, 'a1')).toBe(0)
    expect(partyIndexOf(battle, 'a2')).toBe(1)
    expect(partyIndexOf(battle, 'e1')).toBe(-1)
  })
})

describe('unitClasses', () => {
  const battle = testBattle([])

  it('marks enemies, the picked unit and adventurers who have acted', () => {
    expect(unitClasses(battle, testEnemy(), undefined)).toBe('unit unit-enemy')
    expect(unitClasses(battle, testUnit(), 'a1')).toBe('unit  unit-selected')
    expect(unitClasses(battle, testUnit({ acted: true }), undefined)).toBe('unit  unit-done')
  })

  it('fades the fallen and rings anyone with a Barrier', () => {
    expect(unitClasses(battle, testUnit({ hp: 0, acted: true }), undefined)).toBe('unit  unit-fallen')
    expect(unitClasses(battle, testUnit({ barrierTurns: 2 }), undefined)).toBe('unit  unit-barrier')
  })

  it('rings the adventurer being parried at', () => {
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false }
    expect(unitClasses(testBattle([], { parry }), testUnit(), undefined)).toBe('unit  unit-selected')
  })
})

describe('unitBox', () => {
  it('places and sizes a unit by percent of the board', () => {
    expect(unitBox({ x: 2, y: 1 }, 4, 2)).toMatchObject({ left: '50%', top: '50%', width: '25%', height: '50%' })
  })

  // CSS padding in % counts from the whole board's width, not the unit's. A fixed "2%" was fine on
  // a small board but on the 30-wide quest board it was wider than half a tile, so the sprite got
  // no room at all and vanished (and on the 20-wide ambush board it was tiny). So the padding is
  // worked out per board, as a share of one tile, and every board size must leave the sprite most of its tile.
  it.each([
    ['quest board', MAP_COLS, MAP_ROWS],
    ['ambush board', AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS],
    ['village gate board', VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS],
    ['a tiny test board', 4, 2],
  ])('leaves the sprite most of its tile on the %s', (_name, cols, rows) => {
    const box = unitBox({ x: 0, y: 0 }, cols, rows)
    const tileWidth = 100 / cols
    const [vertical, horizontal] = box.padding.split(' ').map((part) => parseFloat(part))
    const spriteWidth = tileWidth - 2 * horizontal
    const spriteHeight = tileWidth - 2 * vertical
    expect(spriteWidth / tileWidth).toBeGreaterThanOrEqual(0.9)
    expect(spriteHeight / tileWidth).toBeGreaterThanOrEqual(0.9)
  })
})

describe('facing on the board (unit-flipped)', () => {
  it('turns bandits round to face the party at the start (their hero layers face right)', () => {
    const bandit = testEnemy({ outfit: { armor: 'leather-armor', weapon: 'short-sword' } })
    expect(unitClasses(testBattle([bandit]), bandit, undefined)).toContain('unit-flipped')
    const skeleton = testEnemy()
    expect(unitClasses(testBattle([skeleton]), skeleton, undefined)).not.toContain('unit-flipped')
  })

  it('flips a hero who faces left and a monster who faces right', () => {
    expect(isFlipped(testUnit({ side: 'party' }))).toBe(false)
    expect(isFlipped(testUnit({ side: 'party', facing: 'left' }))).toBe(true)
    expect(isFlipped(testEnemy({ facing: 'right' }))).toBe(true)
  })

  it('never flips a cart or a door', () => {
    expect(isFlipped(testUnit({ side: 'party', structure: 'cart', facing: 'left' }))).toBe(false)
  })
})
