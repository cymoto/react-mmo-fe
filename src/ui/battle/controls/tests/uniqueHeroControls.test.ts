/**
 * Noelani's controls on the battle screen: her popup's "Shoot (2 left)" and Dash lines, where Dash
 * can go (tinted and aimable), a click on a landing tile, and the arrow keys while picking one.
 */
import { describe, expect, it } from 'vitest'
import { tileKey } from '../../../../battle/grid'
import { mainItems } from '../actionPopup'
import { aimingInfo } from '../aimingInfo'
import { rangeTiles, targetIds, walkShotTiles } from '../battleTargets'
import { decideClick } from '../clickDecision'
import { hoverAfterDirection, startTargeting } from '../keyboardTargeting'
import { dashCommand } from '../battleActions'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import type { Mode } from '../battleModes'
import { NOELANI_PISTOLS, NOELANI_DASH } from '../../../../uniqueHeroes/tests/heroKits'

const PISTOLS = NOELANI_PISTOLS
const noelani = testUnit({ id: 'noelani', name: 'Noelani', uniqueHeroId: 'noelani', tile: { x: 0, y: 0 } })
const bandit = testEnemy({ tile: { x: 2, y: 0 } })
const battle = testBattle([noelani, bandit])

const ids = (items: { id: string }[]) => items.map((item) => item.id)

describe('her action popup', () => {
  it('has "Shoot (2 left)" for her pistols and a Dash line, and no separate Attack', () => {
    const items = mainItems(battle, noelani)
    expect(ids(items)).toEqual(['pistol', 'dash', 'spell', 'miracle', 'item', 'wait'])
    expect(items[0].label).toBe(`Shoot (${PISTOLS.shotsPerTurn} left)`)
    expect(items[1]).toMatchObject({ label: NOELANI_DASH.name, enabled: true, choice: { kind: 'move', move: 'dash' } })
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

describe('Vairess’s controls (fists and Fae talents)', () => {
  const vairess = testUnit({ id: 'vairess', name: 'Vairess', uniqueHeroId: 'vairess', tile: { x: 0, y: 0 }, talents: ['fairydust', 'blink'] })
  // Three tiles away in a straight line: her lunge lands next to it.
  const far = testEnemy({ id: 'far', tile: { x: 3, y: 0 } })
  const vairessBattle = testBattle([vairess, far])

  it('has a Punch line, no Shoot or Dash, and no Spell or Miracle (her Fae talents take their place)', () => {
    const items = mainItems(vairessBattle, vairess)
    expect(items[0]).toMatchObject({ id: 'attack', label: 'Punch', enabled: true })
    expect(ids(items)).not.toContain('pistol')
    expect(ids(items)).not.toContain('dash')
    expect(ids(items)).not.toContain('spell')
    expect(ids(items)).not.toContain('miracle')
  })

  it('has exactly Punch, Fae talents, Item and Wait, in that order', () => {
    const items = mainItems(vairessBattle, vairess)
    expect(ids(items)).toEqual(['attack', 'talent', 'item', 'wait'])
    expect(items[1].label).toBe('Fae talents ▸')
  })

  it('greys Punch out once she has punched or used a talent this turn', () => {
    const talented = { ...vairess, splitTurn: { shot: false, slashed: false, stepsUsed: 0, talentUsed: true } }
    expect(mainItems(testBattle([talented, far]), talented)[0]).toMatchObject({ label: 'Punch', enabled: false })
  })

  it('lights up an enemy her lunge reaches, and the tiles she could punch', () => {
    expect(targetIds(vairessBattle, { kind: 'acting', unit: 'vairess' }, vairess).has('far')).toBe(true)
    const tiles = rangeTiles(vairessBattle, vairess, 'attack')
    expect(tiles.has(tileKey({ x: 1, y: 0 }))).toBe(true)
    // Straight down, her lunge's last landing is 3 tiles away: she can punch one tile further, no more.
    expect(tiles.has(tileKey({ x: 0, y: 4 }))).toBe(true)
    expect(tiles.has(tileKey({ x: 0, y: 5 }))).toBe(false)
  })

  it('leaves an ordinary hero their Spell and Miracle lines', () => {
    expect(ids(mainItems(battle, testUnit()))).toEqual(expect.arrayContaining(['spell', 'miracle']))
  })
})

describe('Penelope’s controls (her spiked club)', () => {
  const penelope = testUnit({ id: 'penelope', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 0, y: 0 }, attackRange: 1 })
  const next = testEnemy({ id: 'next', tile: { x: 1, y: 0 } })
  const penelopeBattle = testBattle([penelope, next])

  it('has a plain Attack line for her smash, and keeps Spell and Miracle like any hero', () => {
    const items = mainItems(penelopeBattle, penelope)
    expect(items[0]).toMatchObject({ id: 'attack', label: 'Attack', enabled: true })
    expect(ids(items)).toEqual(expect.arrayContaining(['spell', 'miracle']))
    expect(ids(items)).not.toContain('pistol')
  })

  it('greys Attack out once her action this turn is used (Bodyguard, n: guard or attack)', () => {
    const used = { ...penelope, splitTurn: { shot: false, slashed: false, stepsUsed: 0, attacked: true } }
    expect(mainItems(testBattle([used, next]), used)[0]).toMatchObject({ label: 'Attack', enabled: false })
  })
})
