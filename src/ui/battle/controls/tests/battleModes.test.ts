import { describe, expect, it } from 'vitest'
import { activeMove, previewing, shownItem, shownMove, aimedSpellOf, currentMode, hoveredTile, isMenuOpen, menuUnitOf, modeOffBoard, modeOnHover, startMoving, type MenuMode, type Mode } from '../battleModes'
import { testBattle, testUnit } from '../../tests/fixtures'

describe('the menu modes', () => {
  it('counts acting and targeting as the menu being open', () => {
    expect(isMenuOpen({ kind: 'acting', unit: 'a1' })).toBe(true)
    expect(isMenuOpen({ kind: 'targeting', unit: 'a1', move: 'attack' })).toBe(true)
    expect(isMenuOpen({ kind: 'idle' })).toBe(false)
    expect(isMenuOpen({ kind: 'moving', unit: 'a1', path: [] })).toBe(false)
  })

  it('uses a normal attack until a move is picked', () => {
    expect(activeMove({ kind: 'acting', unit: 'a1' })).toBe('attack')
    expect(activeMove({ kind: 'targeting', unit: 'a1', move: 'heal' })).toBe('heal')
  })

  it('knows whose menu is open and the tile under the mouse', () => {
    const hover = { x: 3, y: 2 }
    expect(menuUnitOf({ kind: 'acting', unit: 'a2', hover })).toBe('a2')
    expect(hoveredTile({ kind: 'acting', unit: 'a2', hover })).toEqual(hover)
    expect(menuUnitOf({ kind: 'idle' })).toBeNull()
    expect(hoveredTile({ kind: 'idle' })).toBeUndefined()
  })

  it('only counts aimed spells as aiming', () => {
    expect(aimedSpellOf({ kind: 'targeting', unit: 'a1', move: 'fireball' })).toBe('fireball')
    expect(aimedSpellOf({ kind: 'targeting', unit: 'a1', move: 'heal' })).toBeNull()
    expect(aimedSpellOf({ kind: 'targeting', unit: 'a1', move: 'attack' })).toBeNull()
  })
})

describe('currentMode', () => {
  it('keeps the chosen mode while the adventurer can still act', () => {
    const battle = testBattle([testUnit()])
    const chosen: Mode = { kind: 'moving', unit: 'a1', path: [{ x: 0, y: 0 }] }
    expect(currentMode(chosen, battle)).toBe(chosen)
  })

  it('drops to idle once the battle is over or a parry waits', () => {
    const chosen: Mode = { kind: 'acting', unit: 'a1' }
    expect(currentMode(chosen, testBattle([testUnit()], { result: 'won' }))).toEqual({ kind: 'idle' })
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false }
    expect(currentMode(chosen, testBattle([testUnit()], { parry }))).toEqual({ kind: 'idle' })
  })

  it('drops a stale mode for someone who has acted or fallen', () => {
    expect(currentMode({ kind: 'acting', unit: 'a1' }, testBattle([testUnit({ acted: true })]))).toEqual({ kind: 'idle' })
    expect(currentMode({ kind: 'acting', unit: 'a1' }, testBattle([testUnit({ hp: 0 })]))).toEqual({ kind: 'idle' })
  })

  it('opens the menu for an adventurer who walked but has not acted (after a reload)', () => {
    const battle = testBattle([testUnit({ moved: true })])
    expect(currentMode({ kind: 'idle' }, battle)).toEqual({ kind: 'acting', unit: 'a1' })
    // Moving again isn't allowed once they've walked, so that mode turns into the menu too.
    expect(currentMode({ kind: 'moving', unit: 'a1', path: [] }, battle)).toEqual({ kind: 'acting', unit: 'a1' })
  })
})

describe('the mouse', () => {
  it('remembers the hovered tile while the menu is open', () => {
    const tile = { x: 1, y: 1 }
    expect(modeOnHover({ kind: 'acting', unit: 'a1' }, tile, undefined, new Map())).toEqual({ kind: 'acting', unit: 'a1', hover: tile, preview: undefined })
  })

  it('stretches the arrow to a reachable tile while moving', () => {
    const unit = testUnit()
    const route = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
    const next = modeOnHover(startMoving(unit), { x: 1, y: 0 }, unit, new Map([['1,0', route]]))
    expect(next).toEqual({ kind: 'moving', unit: 'a1', path: route })
  })

  it('changes nothing when idle', () => {
    expect(modeOnHover({ kind: 'idle' }, { x: 1, y: 1 }, undefined, new Map())).toBeNull()
  })

  it('forgets the hovered tile when the mouse leaves the board', () => {
    expect(modeOffBoard({ kind: 'acting', unit: 'a1', hover: { x: 1, y: 1 } })).toEqual({ kind: 'acting', unit: 'a1', hover: undefined })
    expect(modeOffBoard({ kind: 'acting', unit: 'a1' })).toBeNull()
  })
})

describe('hovering a menu button', () => {
  it('shows that move until the mouse leaves the button', () => {
    const acting: Mode = { kind: 'acting', unit: 'a1' }
    const withHeal = previewing(acting, 'heal')
    expect(shownMove(withHeal as MenuMode)).toBe('heal')
    expect(shownMove(previewing(withHeal, null) as MenuMode)).toBe('attack')
  })

  it('shows the picked move otherwise', () => {
    expect(shownMove({ kind: 'targeting', unit: 'a1', move: 'firebolt' })).toBe('firebolt')
  })

  it('shows an item line the cursor is on (and forgets it for a move line)', () => {
    const withPotion = previewing({ kind: 'acting', unit: 'a1' }, null, { item: 'potion', target: 'a2' })
    expect(shownItem(withPotion)).toEqual({ item: 'potion', target: 'a2' })
    expect(shownItem(previewing(withPotion, 'heal'))).toBeNull()
    expect(shownItem({ kind: 'idle' })).toBeNull()
  })

  it('forgets the item line once the mouse is on the board again', () => {
    const withPotion = previewing({ kind: 'acting', unit: 'a1' }, null, { item: 'potion', target: 'a2' })
    expect(shownItem(modeOnHover(withPotion, { x: 1, y: 1 }, undefined, new Map())!)).toBeNull()
  })

  it('forgets the button once the mouse is on the board again', () => {
    const withHeal = previewing({ kind: 'acting', unit: 'a1' }, 'heal')
    expect(modeOnHover(withHeal, { x: 1, y: 1 }, undefined, new Map())).toEqual({ kind: 'acting', unit: 'a1', hover: { x: 1, y: 1 }, preview: undefined })
  })
})
