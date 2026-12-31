/**
 * Noelani's controls on the battle screen: her popup's "Shoot (2 left)" and Dash lines, where Dash
 * can go (tinted and aimable), a click on a landing tile, and the arrow keys while picking one.
 */
import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../../../config/uniqueHeroes'
import { tileKey } from '../../../../battle/grid'
import { mainItems } from '../actionPopup'
import { aimingInfo, rangeTiles, targetIds, walkShotTiles } from '../battleTargets'
import { decideClick } from '../clickDecision'
import { hoverAfterDirection, startTargeting } from '../keyboardTargeting'
import { dashCommand } from '../battleActions'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import type { Mode } from '../battleModes'

const PISTOLS = UNIQUE_HEROES.noelani.pistols
const noelani = testUnit({ id: 'noelani', name: 'Noelani', uniqueHeroId: 'noelani', tile: { x: 0, y: 0 } })
const bandit = testEnemy({ tile: { x: 2, y: 0 } })
const battle = testBattle([noelani, bandit])

const ids = (items: { id: string }[]) => items.map((item) => item.id)

describe('her action popup', () => {
  it('has "Shoot (2 left)" for her pistols and a Dash line, and no separate Attack', () => {
    const items = mainItems(battle, noelani)
    expect(ids(items)).toEqual(['pistol', 'dash', 'spell', 'miracle', 'item', 'wait'])
    expect(items[0].label).toBe(`Shoot (${PISTOLS.shotsPerTurn} left)`)
    expect(items[1]).toMatchObject({ label: UNIQUE_HEROES.noelani.dash.name, enabled: true, choice: { kind: 'move', move: 'dash' } })
  })

  it('counts her shots down, and greys Shoot out once both are fired', () => {
    const shotOnce = { ...noelani, splitTurn: { shot: true, slashed: false, stepsUsed: 0, shotsFired: 1 } }
    expect(mainItems(testBattle([shotOnce, bandit]), shotOnce)[0]).toMatchObject({ label: 'Shoot (1 left)', enabled: true })
    const shotTwice = { ...noelani, splitTurn: { shot: true, slashed: false, stepsUsed: 0, shotsFired: 2 } }
    expect(mainItems(testBattle([shotTwice, bandit]), shotTwice)[0]).toMatchObject({ label: 'Shoot (0 left)', enabled: false })
  })

  it('greys Dash out while it waits, saying when it is back', () => {
    const waitTwo = { ...noelani, dashWait: 2 }
    expect(mainItems(testBattle([waitTwo, bandit]), waitTwo)[1]).toMatchObject({ label: 'Dash (ready in 2 turns)', enabled: false })
    const waitOne = { ...noelani, dashWait: 1 }
    expect(mainItems(testBattle([waitOne, bandit]), waitOne)[1]).toMatchObject({ label: 'Dash (ready next turn)', enabled: false })
  })

  it('gives an ordinary hero no Dash line', () => {
    expect(ids(mainItems(battle, testUnit()))).not.toContain('dash')
  })
})

describe('her pistols’ range on the board', () => {
  it('reaches the pistols’ range, and the enemy lights up', () => {
    const tiles = rangeTiles(battle, noelani, 'pistol')
    expect(tiles.has(tileKey({ x: PISTOLS.range, y: 0 }))).toBe(true)
    expect(tiles.has(tileKey({ x: PISTOLS.range + 1, y: 0 }))).toBe(false)
    expect(targetIds(battle, { kind: 'acting', unit: 'noelani' }, noelani).has(bandit.id)).toBe(true)
  })

  it('tints where she could shoot from while she picks where to walk', () => {
    const mode: Mode = { kind: 'moving', unit: 'noelani', path: [noelani.tile] }
    expect(walkShotTiles(battle, mode, noelani).has(tileKey({ x: PISTOLS.range, y: 0 }))).toBe(true)
  })
})

describe('picking where to Dash', () => {
  const dashing: Mode = { kind: 'targeting', unit: 'noelani', move: 'dash', hover: { x: 4, y: 0 } }

  it('lights up her landing tiles (straight lines, past the enemy), and the one under the mouse', () => {
    const { aimable, aimHits } = aimingInfo(battle, dashing, noelani)
    expect(aimable.has(tileKey({ x: 4, y: 0 }))).toBe(true)
    expect(aimable.has(tileKey({ x: 2, y: 0 }))).toBe(false)
    expect(aimable.has(tileKey({ x: 1, y: 1 }))).toBe(false)
    expect([...aimHits]).toEqual([tileKey({ x: 4, y: 0 })])
    expect(targetIds(battle, dashing, noelani).size).toBe(0)
  })

  it('a click on a tile dashes there', () => {
    const context = { battle, mode: dashing, selected: noelani, reachable: new Map(), targets: new Set<string>(), aiming: null }
    expect(decideClick(context, { x: 4, y: 0 })).toEqual({ kind: 'dash', unit: noelani, tile: { x: 4, y: 0 } })
    expect(dashCommand('noelani', { x: 4, y: 0 })).toEqual({ type: 'dash', unit: 'noelani', to: { x: 4, y: 0 } })
  })

  it('the arrow keys start on her and hop to the nearest landing that way, past the enemy', () => {
    const start = startTargeting(battle, noelani, 'dash')
    expect(start.hover).toEqual(noelani.tile)
    expect(hoverAfterDirection(battle, start, noelani, new Map(), 'right')).toEqual({ x: 1, y: 0 })
    const past = { ...start, hover: { x: 1, y: 0 } }
    expect(hoverAfterDirection(battle, past, noelani, new Map(), 'right')).toEqual({ x: 3, y: 0 })
    expect(hoverAfterDirection(battle, start, noelani, new Map(), 'down')).toEqual({ x: 0, y: 1 })
  })
})
