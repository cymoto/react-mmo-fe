import { describe, expect, it } from 'vitest'
import { allTiles, arrowPoints, highlightClass, isFlipped, isLyingAlly, parryKey, partyIndexOf, poolBars, tileClass, unitBox, unitClasses, unitsOnBoard, type Highlights } from '../boardLook'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import { MAP_COLS, MAP_ROWS } from '../../../../config/terrain'
import { AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS } from '../../../../config/fights'

/** No highlights, unless a test adds some. */
function highlights(overrides: Partial<Highlights> = {}): Highlights {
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

describe('parryKey', () => {
  it('changes with each attacker and as the enemies left to act get fewer', () => {
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: ['e2', 'e3'], slow: false, shielded: false }
    const first = parryKey(testBattle([], { parry, turn: 2 }))
    const second = parryKey(testBattle([], { parry: { ...parry, attackerId: 'e2', enemiesLeft: ['e3'] }, turn: 2 }))
    expect(first).toBe('2-e1-a1-2')
    expect(second).not.toBe(first)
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

describe('poolBars', () => {
  // Firebolt is a spell (paid with MP); Heal is a miracle (paid with Divinity).
  it('shows no bars for someone who knows no spells or miracles', () => {
    expect(poolBars(testUnit({ mp: 2, maxMp: 10, divinity: 1, maxDivinity: 10 }))).toEqual([])
  })

  it('shows a blue MP bar for a spell caster below full MP, as a share of the max', () => {
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 5, maxMp: 10 }))).toEqual([{ pool: 'mp', percent: 50 }])
  })

  it('hides the MP bar while MP is full, or when the max is 0', () => {
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 10, maxMp: 10 }))).toEqual([])
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 0, maxMp: 0 }))).toEqual([])
  })

  it('shows a gold Divinity bar for a miracle worker below full Divinity', () => {
    expect(poolBars(testUnit({ spells: ['heal'], divinity: 3, maxDivinity: 12 }))).toEqual([{ pool: 'divinity', percent: 25 }])
  })

  it('hides the Divinity bar while Divinity is full', () => {
    expect(poolBars(testUnit({ spells: ['heal'], divinity: 12, maxDivinity: 12 }))).toEqual([])
  })

  it('does not show an MP bar for a miracle worker, or a Divinity bar for a spell caster', () => {
    expect(poolBars(testUnit({ spells: ['heal'], mp: 1, maxMp: 10, divinity: 12, maxDivinity: 12 }))).toEqual([])
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 10, maxMp: 10, divinity: 1, maxDivinity: 10 }))).toEqual([])
  })

  it('stacks both bars, MP first, for someone who knows both and is low on both', () => {
    const unit = testUnit({ spells: ['firebolt', 'heal'], mp: 0, maxMp: 10, divinity: 5, maxDivinity: 10 })
    expect(poolBars(unit)).toEqual([
      { pool: 'mp', percent: 0 },
      { pool: 'divinity', percent: 50 },
    ])
  })
})

describe('the shot range from the walk tile', () => {
  it('tints red where a ranged adventurer could shoot from the tile they’d walk to, mixed with blue where they could also walk', () => {
    const battle = testBattle([testUnit()])
    expect(highlightClass(battle, highlights({ walkShots: new Set(['4,4']) }), { x: 4, y: 4 })).toBe('tile-shot')
    expect(highlightClass(battle, highlights({ walkShots: new Set(['4,4']), reachable: new Set(['4,4']) }), { x: 4, y: 4 })).toBe('tile-reach-shot')
  })
})
