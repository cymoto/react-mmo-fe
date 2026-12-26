import { describe, expect, it } from 'vitest'
import {
  activeMove,
  afterWalkStep,
  backToStart,
  playsWalk,
  previewing,
  shownMove,
  aimedSpellOf,
  currentMode,
  drawnTile,
  escapeStep,
  hoveredTile,
  isMenuOpen,
  isWalking,
  menuUnitOf,
  modeOffBoard,
  modeOnHover,
  startMoving,
  STEP_MS,
  stepBack,
  walkRoute,
  walkStepDelay,
  type MenuMode,
  type Mode,
} from '../battleModes'
import { testBattle, testUnit } from '../../tests/fixtures'

const walking = (step: number): Extract<Mode, { kind: 'walking' }> => ({
  kind: 'walking',
  unit: 'a1',
  path: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
  step,
})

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

describe('walking', () => {
  it("starts the arrow at the picked adventurer's feet", () => {
    expect(startMoving(testUnit({ tile: { x: 2, y: 3 } }))).toEqual({ kind: 'moving', unit: 'a1', path: [{ x: 2, y: 3 }] })
  })

  it('walks the arrow when it ends on the clicked tile, and the shortest way otherwise', () => {
    const arrow = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    const shortest = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]
    const other = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
    const reachable = new Map([['1,1', shortest], ['1,0', other]])
    expect(walkRoute(arrow, { x: 1, y: 1 }, reachable)).toBe(arrow)
    expect(walkRoute(arrow, { x: 1, y: 0 }, reachable)).toBe(other)
  })

  it('steps along the path every STEP_MS, then opens the menu at once', () => {
    expect(afterWalkStep(walking(0))).toEqual(walking(1))
    expect(walkStepDelay(walking(0))).toBe(STEP_MS)
    expect(afterWalkStep(walking(2))).toEqual({ kind: 'acting', unit: 'a1' })
    expect(walkStepDelay(walking(2))).toBe(0)
  })

  it('draws the walking adventurer on their current step, and everyone else on their tile', () => {
    const walker = testUnit()
    const other = testUnit({ id: 'a2', tile: { x: 5, y: 5 } })
    expect(drawnTile(walking(1), walker)).toEqual({ x: 1, y: 0 })
    expect(drawnTile(walking(1), other)).toEqual({ x: 5, y: 5 })
    expect(isWalking(walking(1), walker)).toBe(true)
    expect(isWalking(walking(1), other)).toBe(false)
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

describe('escapeStep', () => {
  const walked = testUnit({ tile: { x: 2, y: 0 }, moved: true, movedFrom: { x: 0, y: 0 } })

  it('goes from picking a target back to the popup', () => {
    expect(escapeStep({ kind: 'targeting', unit: 'a1', move: 'attack' }, walked)).toEqual({ next: { kind: 'acting', unit: 'a1' } })
  })

  it('from the popup, undoes the walk and leaves the adventurer picked on their first tile', () => {
    expect(escapeStep({ kind: 'acting', unit: 'a1' }, walked)).toEqual({
      next: { kind: 'moving', unit: 'a1', path: [{ x: 0, y: 0 }] },
      cancelMoveOf: 'a1',
    })
  })

  it('lets go while picking where to walk, and does nothing with nobody picked', () => {
    expect(escapeStep({ kind: 'moving', unit: 'a1', path: [] }, walked)).toEqual({ next: { kind: 'idle' } })
    expect(escapeStep({ kind: 'idle' }, undefined)).toBeNull()
  })
})

describe('stepBack', () => {
  it('goes from picking a target back to the menu', () => {
    expect(stepBack({ kind: 'targeting', unit: 'a1', move: 'attack' })).toEqual({ next: { kind: 'acting', unit: 'a1' } })
  })

  it('takes the walk back from the menu', () => {
    expect(stepBack({ kind: 'acting', unit: 'a1' })).toEqual({ next: { kind: 'idle' }, cancelMoveOf: 'a1' })
  })

  it('lets go while moving, and does nothing when idle or walking', () => {
    expect(stepBack({ kind: 'moving', unit: 'a1', path: [] })).toEqual({ next: { kind: 'idle' } })
    expect(stepBack({ kind: 'idle' })).toBeNull()
    expect(stepBack(walking(0))).toBeNull()
  })
})

describe('backToStart (Escape)', () => {
  it('takes a walked adventurer back to where they started, still picked so another square can be chosen', () => {
    const walked = testUnit({ tile: { x: 3, y: 0 }, moved: true, movedFrom: { x: 1, y: 0 } })
    expect(backToStart({ kind: 'acting', unit: 'a1' }, walked)).toEqual({ next: { kind: 'moving', unit: 'a1', path: [{ x: 1, y: 0 }] }, cancelMoveOf: 'a1' })
  })

  it('also goes all the way back from picking a target', () => {
    const walked = testUnit({ tile: { x: 3, y: 0 }, moved: true, movedFrom: { x: 1, y: 0 } })
    expect(backToStart({ kind: 'targeting', unit: 'a1', move: 'attack' }, walked)?.cancelMoveOf).toBe('a1')
  })

  it('lets go while moving, and does nothing when idle', () => {
    expect(backToStart({ kind: 'moving', unit: 'a1', path: [] }, testUnit())).toEqual({ next: { kind: 'idle' } })
    expect(backToStart({ kind: 'idle' }, undefined)).toBeNull()
  })
})

describe('playsWalk', () => {
  it('plays the walk animation as soon as an adventurer is picked, and while they walk', () => {
    const unit = testUnit()
    expect(playsWalk(startMoving(unit), unit)).toBe(true)
    expect(playsWalk(walking(0), unit)).toBe(true)
    expect(playsWalk({ kind: 'acting', unit: 'a1' }, unit)).toBe(false)
    expect(playsWalk(startMoving(unit), testUnit({ id: 'a2' }))).toBe(false)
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

  it('forgets the button once the mouse is on the board again', () => {
    const withHeal = previewing({ kind: 'acting', unit: 'a1' }, 'heal')
    expect(modeOnHover(withHeal, { x: 1, y: 1 }, undefined, new Map())).toEqual({ kind: 'acting', unit: 'a1', hover: { x: 1, y: 1 }, preview: undefined })
  })
})
