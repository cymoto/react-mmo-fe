import { describe, expect, it } from 'vitest'
import { allTiles, arrowPoints, highlightClass, tileClass, type Highlights } from '../boardLook'
import { isLyingAlly, unitClasses } from '../unitLook'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

/** No highlights, unless a test adds some. */
const highlights = (overrides: Partial<Highlights> = {}): Highlights => {
  return { aimHits: new Set(), aimable: new Set(), targets: new Set(), reachable: new Set(), range: new Set(), friendlyRange: false, walkShots: new Set(), ...overrides }
}

describe('allTiles', () => {
  it('lists every tile row by row, the way a CSS grid fills', () => {
    expect(allTiles(2, 2)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ])
  })
})

describe('tileClass on a ship’s deck', () => {
  it('draws planks for open tiles and masts for walls', () => {
    const battle = testBattle([], { map: { cols: 3, rows: 1, walls: [{ x: 1, y: 0 }], lakes: [], forests: [], deck: true } })
    expect(tileClass(battle, highlights(), { x: 0, y: 0 })).toBe('tile tile-deck')
    expect(tileClass(battle, highlights(), { x: 1, y: 0 })).toBe('tile tile-mast')
  })
})

describe('tileClass', () => {
  const battle = testBattle([], {
    map: { cols: 8, rows: 6, walls: [{ x: 1, y: 0 }], lakes: [{ x: 2, y: 0 }], forests: [{ x: 3, y: 0 }] },
    ice: [{ tile: { x: 4, y: 0 }, meltsOnTurn: 3 }],
  })

  it('draws each terrain', () => {
    expect(tileClass(battle, highlights(), { x: 0, y: 0 })).toBe('tile')
    expect(tileClass(battle, highlights(), { x: 1, y: 0 })).toBe('tile tile-mountain')
    expect(tileClass(battle, highlights(), { x: 2, y: 0 })).toBe('tile tile-lake')
    expect(tileClass(battle, highlights(), { x: 3, y: 0 })).toBe('tile tile-forest')
    expect(tileClass(battle, highlights(), { x: 4, y: 0 })).toBe('tile tile-ice')
  })

  it('adds a highlight on open ground, but never on a wall', () => {
    const reach = highlights({ reachable: new Set(['0,0', '1,0', '2,0']) })
    expect(tileClass(battle, reach, { x: 0, y: 0 })).toBe('tile tile-reach')
    expect(tileClass(battle, reach, { x: 2, y: 0 })).toBe('tile tile-lake tile-reach')
    expect(tileClass(battle, reach, { x: 1, y: 0 })).toBe('tile tile-mountain')
  })
})

describe('highlightClass', () => {
  const ally = testUnit({ id: 'a2', tile: { x: 1, y: 1 } })
  const enemy = testEnemy({ tile: { x: 2, y: 2 } })
  const battle = testBattle([testUnit(), ally, enemy])

  it('is red for an enemy target and teal for an ally target', () => {
    expect(highlightClass(battle, highlights({ targets: new Set(['e1']) }), enemy.tile)).toBe('tile-target')
    expect(highlightClass(battle, highlights({ targets: new Set(['a2']) }), ally.tile)).toBe('tile-heal')
  })

  it('puts what an aimed spell hits over where it can aim, and both over a target or a walk', () => {
    const all = highlights({ aimHits: new Set(['1,1']), aimable: new Set(['1,1', '2,2']), targets: new Set(['a2', 'e1']), reachable: new Set(['2,2']) })
    expect(highlightClass(battle, all, ally.tile)).toBe('tile-target')
    expect(highlightClass(battle, all, enemy.tile)).toBe('tile-aim')
  })

  it('is blue where the adventurer can walk, and nothing elsewhere', () => {
    expect(highlightClass(battle, highlights({ reachable: new Set(['5,5']) }), { x: 5, y: 5 })).toBe('tile-reach')
    expect(highlightClass(battle, highlights(), { x: 5, y: 5 })).toBeNull()
  })
})

describe('the range of a hovered move', () => {
  it('tints the tiles in range red for a move that hurts, and green for one cast on allies', () => {
    const battle = testBattle([testUnit()])
    expect(highlightClass(battle, highlights({ range: new Set(['2,2']) }), { x: 2, y: 2 })).toBe('tile-range')
    expect(highlightClass(battle, highlights({ range: new Set(['2,2']), friendlyRange: true }), { x: 2, y: 2 })).toBe('tile-range-friendly')
  })

  it('shows a target in range in full colour over the range tint', () => {
    const enemy = testEnemy({ tile: { x: 2, y: 2 } })
    const battle = testBattle([testUnit(), enemy])
    expect(highlightClass(battle, highlights({ range: new Set(['2,2']), targets: new Set(['e1']) }), { x: 2, y: 2 })).toBe('tile-target')
  })
})

describe('arrowPoints', () => {
  it('runs through the middle of each tile', () => {
    expect(arrowPoints([{ x: 0, y: 0 }, { x: 1, y: 2 }])).toBe('0.5,0.5 1.5,2.5')
  })
})

describe('the village wall and gate', () => {
  const door = testUnit({ id: 'door-1', kind: 'door', structure: 'door', tile: { x: 3, y: 2 }, acted: true })
  const battle = testBattle([door], { map: { cols: 8, rows: 6, walls: [], lakes: [], forests: [], ramparts: [{ x: 3, y: 0 }] } })

  it('draws the wall, and the gateway under a door (standing or broken)', () => {
    expect(tileClass(battle, highlights(), { x: 3, y: 0 })).toBe('tile tile-rampart')
    expect(tileClass(battle, highlights(), { x: 3, y: 2 })).toBe('tile tile-gate')
    const broken = testBattle([{ ...door, hp: 0 }], { map: battle.map })
    expect(tileClass(broken, highlights(), { x: 3, y: 2 })).toBe('tile tile-gate')
  })

  it('a broken door is not drawn (the gateway is open), nor greyed out while standing', () => {
    expect(isLyingAlly(battle, { ...door, hp: 0 })).toBe(false)
    expect(unitClasses(battle, door, undefined)).not.toContain('unit-done')
    expect(unitClasses(battle, door, undefined)).toContain('unit-structure')
  })
})

describe('the shot range from the walk tile', () => {
  it('tints red where a ranged adventurer could shoot from the tile they’d walk to, mixed with blue where they could also walk', () => {
    const battle = testBattle([testUnit()])
    expect(highlightClass(battle, highlights({ walkShots: new Set(['4,4']) }), { x: 4, y: 4 })).toBe('tile-shot')
    expect(highlightClass(battle, highlights({ walkShots: new Set(['4,4']), reachable: new Set(['4,4']) }), { x: 4, y: 4 })).toBe('tile-reach-shot')
  })
})
