import { describe, expect, it } from 'vitest'
import type { Battle } from '../../../../battle/battleState'
import type { Mode } from '../battleModes'
import { decideClick, type ClickContext } from '../clickDecision'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

const hero = testUnit({ tile: { x: 0, y: 0 } })
const enemy = testEnemy({ tile: { x: 1, y: 0 } })

/** A click context on a battle with the hero and the enemy, idle unless a test says otherwise. */
const context = (overrides: Partial<ClickContext> = {}, battle: Battle = testBattle([hero, enemy])): ClickContext => {
  return { battle, mode: { kind: 'idle' }, selected: undefined, reachable: new Map(), targets: new Set(), aiming: null, ...overrides }
}

describe('decideClick', () => {
  it('picks an adventurer who can still act', () => {
    expect(decideClick(context(), hero.tile)).toEqual({ kind: 'pick', unit: hero })
  })

  it('lets go when an empty tile is clicked while idle or moving', () => {
    expect(decideClick(context(), { x: 5, y: 5 })).toEqual({ kind: 'letGo' })
    const moving: Mode = { kind: 'moving', unit: 'a1', path: [hero.tile] }
    expect(decideClick(context({ mode: moving, selected: hero }), { x: 5, y: 5 })).toEqual({ kind: 'letGo' })
  })

  it('does not pick an adventurer who has acted', () => {
    const done = testUnit({ acted: true })
    expect(decideClick(context({}, testBattle([done, enemy])), done.tile)).toEqual({ kind: 'letGo' })
  })

  it('walks to a reachable tile, along the arrow', () => {
    const arrow = [hero.tile, { x: 0, y: 1 }]
    const mode: Mode = { kind: 'moving', unit: 'a1', path: arrow }
    const result = decideClick(context({ mode, selected: hero, reachable: new Map([['0,1', arrow]]) }), { x: 0, y: 1 })
    expect(result).toEqual({ kind: 'walk', unit: hero, tile: { x: 0, y: 1 }, route: arrow })
  })

  it('attacks a red enemy while the menu is up, and uses the picked move while targeting', () => {
    const targets = new Set(['e1'])
    expect(decideClick(context({ mode: { kind: 'acting', unit: 'a1' }, selected: hero, targets }), enemy.tile)).toEqual({
      kind: 'use',
      unit: hero,
      move: 'attack',
      target: enemy,
    })
    const targeting: Mode = { kind: 'targeting', unit: 'a1', move: 'firebolt' }
    expect(decideClick(context({ mode: targeting, selected: hero, targets }), enemy.tile)).toMatchObject({ kind: 'use', move: 'firebolt' })
  })

  it("shows the info of an enemy it can't hit right now", () => {
    expect(decideClick(context(), enemy.tile)).toEqual({ kind: 'inspect', enemyId: 'e1' })
    expect(decideClick(context({ mode: { kind: 'acting', unit: 'a1' }, selected: hero }), enemy.tile)).toEqual({ kind: 'inspect', enemyId: 'e1' })
  })

  it('aims an aimed spell at whatever tile is clicked', () => {
    const mode: Mode = { kind: 'targeting', unit: 'a1', move: 'fireball' }
    expect(decideClick(context({ mode, selected: hero, aiming: 'fireball' }), { x: 4, y: 4 })).toEqual({
      kind: 'aim',
      unit: hero,
      spell: 'fireball',
      tile: { x: 4, y: 4 },
    })
  })

  it('ignores clicks on an empty tile while the menu is up', () => {
    expect(decideClick(context({ mode: { kind: 'acting', unit: 'a1' }, selected: hero }), { x: 5, y: 5 })).toEqual({ kind: 'ignore' })
  })

  it('ignores every click mid-walk, after the battle, and while a parry waits', () => {
    const walking: Mode = { kind: 'walking', unit: 'a1', path: [hero.tile], step: 0 }
    expect(decideClick(context({ mode: walking }), hero.tile)).toEqual({ kind: 'ignore' })
    expect(decideClick(context({}, testBattle([hero, enemy], { result: 'lost' })), hero.tile)).toEqual({ kind: 'ignore' })
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false }
    expect(decideClick(context({}, testBattle([hero, enemy], { parry })), hero.tile)).toEqual({ kind: 'ignore' })
  })
})

describe('clicking a cart or a door', () => {
  it('shows what it is', () => {
    const door = testUnit({ id: 'door-1', kind: 'door', structure: 'door', tile: { x: 2, y: 0 }, acted: true })
    expect(decideClick(context({}, testBattle([hero, enemy, door])), door.tile)).toEqual({ kind: 'inspect', enemyId: 'door-1' })
  })
})
