import { describe, expect, it } from 'vitest'
import { tileKey, type Tile } from '../../../../battle/grid'
import type { FightScene, SceneResult } from '../../../../battle/scenes/scenes'
import { BREATH_ACTION } from '../../../../battle/turns/enemyAction'
import { FLAME_ACTION } from '../../../../battle/abilities/warMachine'
import { PREVIEW_FLASH_COUNT, PREVIEW_FLASH_OFF_MS, PREVIEW_FLASH_ON_MS, PREVIEW_RANGE_MS } from '../../../../config/attackPreview'
import { testBattle, testEnemy, testParry, testUnit } from '../../tests/fixtures'
import { isLastPreviewStep, previewOfParry, previewOfScene, previewStepDelay, previewTileClass, type PreviewPlay } from '../attackPreview'

const scene = (actorId: string, action: string, results: SceneResult[]): FightScene => ({ id: 1, actorId, action, terrain: 'plains', results })
const hit = (unitId: string): SceneResult => ({ unitId, change: 'hit', amount: 3 })
const keys = (...tiles: Tile[]): Set<string> => new Set(tiles.map(tileKey))

describe('what an enemy attack previews', () => {
  const hero = testUnit({ id: 'a1', tile: { x: 3, y: 2 } })

  it("shows a melee enemy's reach (the tiles next to it) and flashes the hero it hits, in red", () => {
    const enemy = testEnemy({ tile: { x: 4, y: 2 } })
    const preview = previewOfScene(testBattle([hero, enemy]), scene('e1', 'attacks', [hit('a1')]))!
    expect(preview.range).toEqual(keys({ x: 4, y: 1 }, { x: 3, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 3 }))
    expect(preview.actorTile).toBe(tileKey({ x: 4, y: 2 }))
    expect(preview.targets).toEqual(keys({ x: 3, y: 2 }))
    expect(preview.friendly).toBe(false)
  })

  it("shows an archer's reach by the real shot rules: a mountain in the way blocks it", () => {
    const archer = testEnemy({ tile: { x: 6, y: 2 }, attackRange: 3, minAttackRange: 2 })
    const battle = testBattle([hero, archer], { map: { cols: 8, rows: 6, walls: [{ x: 5, y: 2 }], lakes: [], forests: [] } })
    const preview = previewOfScene(battle, scene('e1', 'attacks', [hit('a1')]))!
    expect(preview.range.has('6,0')).toBe(true)
    // Behind the mountain, straight left of it: blocked. Right next to it: too close.
    expect(preview.range.has('4,2')).toBe(false)
    expect(preview.range.has('7,2')).toBe(false)
  })

  it("an enemy priest's Heal on an ally shows green, with the ally's tile flashing", () => {
    const priest = testEnemy({ id: 'e1', tile: { x: 5, y: 2 } })
    const ally = testEnemy({ id: 'e2', tile: { x: 5, y: 4 } })
    const preview = previewOfScene(testBattle([priest, ally]), scene('e1', 'casts Heal', [{ unitId: 'e2', change: 'heal', amount: 6 }]))!
    expect(preview.friendly).toBe(true)
    expect(preview.targets).toEqual(keys({ x: 5, y: 4 }))
    // Heal reaches 2 steps, and the caster's own tile (a heal can go on yourself).
    expect(preview.range.has('5,2')).toBe(true)
    expect(preview.range.has('5,4')).toBe(true)
    expect(preview.range.has('5,5')).toBe(false)
  })

  it("flashes the dragon's whole breath square, not just the heroes in it", () => {
    const dragon = testEnemy({ tile: { x: 2, y: 2 }, ability: { kind: 'flameBreath', size: 3 } })
    const burned = testUnit({ id: 'a1', tile: { x: 4, y: 2 } })
    const preview = previewOfScene(testBattle([dragon, burned]), scene('e1', BREATH_ACTION, [hit('a1')]))!
    expect(preview.targets.size).toBe(9)
    expect(preview.targets.has('3,1')).toBe(true)
    expect(preview.targets.has('5,3')).toBe(true)
    // Its range is every square it could breathe on: all four sides.
    expect(preview.range.has('1,2')).toBe(true)
    expect(preview.range.has('2,0')).toBe(true)
  })

  it('flashes the whole ring a powder keg blows up, or a wraith drains, or a flamethrower sprays', () => {
    const keg = testEnemy({ tile: { x: 4, y: 3 }, ability: { kind: 'blast', radius: 1 } })
    const near = testUnit({ id: 'a1', tile: { x: 4, y: 2 } })
    const ring = keys({ x: 4, y: 2 }, { x: 3, y: 3 }, { x: 5, y: 3 }, { x: 4, y: 4 })
    expect(previewOfScene(testBattle([keg, near]), scene('e1', 'blows up', [hit('a1')]))!.targets).toEqual(ring)
    const wraith = { ...keg, ability: { kind: 'lifeDrain' as const, range: 1, amount: 2 } }
    expect(previewOfScene(testBattle([wraith, near]), scene('e1', 'drains life', [hit('a1')]))!.targets).toEqual(ring)
    expect(previewOfScene(testBattle([{ ...keg, ability: null }, near]), scene('e1', FLAME_ACTION, [hit('a1')]))!.targets).toEqual(ring)
  })

  it("flashes a Fireball's whole 3 x 3 square", () => {
    const mage = testEnemy({ tile: { x: 6, y: 2 } })
    const burned = testUnit({ id: 'a1', tile: { x: 4, y: 2 } })
    const preview = previewOfScene(testBattle([mage, burned]), scene('e1', 'casts Fireball', [hit('a1')]))!
    expect(preview.targets.size).toBe(9)
    expect(preview.targets.has('4,2')).toBe(true)
  })

  it("shows the pirate captain's pistol reach for a shot from further than its sword reaches", () => {
    const captain = testEnemy({ tile: { x: 6, y: 2 }, ability: { kind: 'pistolAndSword', pistolAttack: 4, pistolRange: 4 } })
    const preview = previewOfScene(testBattle([hero, captain]), scene('e1', 'attacks', [hit('a1')]))!
    expect(preview.range.has('3,2')).toBe(true)
  })

  it('previews nothing for the party, for a counter attack, or for something an enemy does to itself', () => {
    const enemy = testEnemy({ tile: { x: 4, y: 2 } })
    const battle = testBattle([hero, enemy])
    expect(previewOfScene(battle, scene('a1', 'attacks', [hit('e1')]))).toBeNull()
    expect(previewOfScene(battle, scene('e1', 'counters', [hit('a1')]))).toBeNull()
    expect(previewOfScene(battle, scene('e1', 'regenerates', [{ unitId: 'e1', change: 'heal', amount: 2 }]))).toBeNull()
  })

  it('previews the attack waiting on the parry game: the attacker and the hero about to parry', () => {
    const enemy = testEnemy({ tile: { x: 4, y: 2 } })
    const parry = testParry()
    const preview = previewOfParry(testBattle([hero, enemy], { parry }))!
    expect(preview.targets).toEqual(keys({ x: 3, y: 2 }))
    expect(preview.range.has('5,2')).toBe(true)
    expect(previewOfParry(testBattle([hero, enemy]))).toBeNull()
  })
})

describe('how long each step of the preview lasts', () => {
  it('shows the range first, then flashes on and off three times, then is over', () => {
    expect(previewStepDelay(0, false)).toBe(PREVIEW_RANGE_MS)
    expect(previewStepDelay(1, false)).toBe(PREVIEW_FLASH_ON_MS)
    expect(previewStepDelay(2, false)).toBe(PREVIEW_FLASH_OFF_MS)
    expect(isLastPreviewStep(2 * PREVIEW_FLASH_COUNT - 1)).toBe(false)
    expect(isLastPreviewStep(2 * PREVIEW_FLASH_COUNT)).toBe(true)
  })

  it('takes no time at all when the computer asks for less motion', () => {
    expect(previewStepDelay(0, true)).toBe(0)
  })
})

describe('how a tile looks during the preview', () => {
  // The enemy e1 stands on 0,1; it reaches 1,1 and 2,1 and targets 2,1.
  const preview = { actorId: 'e1', actorTile: tileKey({ x: 0, y: 1 }), range: keys({ x: 1, y: 1 }, { x: 2, y: 1 }), targets: keys({ x: 2, y: 1 }), friendly: false }
  const play = (step: number, friendly = false): PreviewPlay => ({ preview: { ...preview, friendly }, step })

  it('tints the range, and lights the target while a flash is on', () => {
    expect(previewTileClass(play(0), { x: 1, y: 1 })).toBe('tile-preview-range')
    expect(previewTileClass(play(0), { x: 2, y: 1 })).toBe('tile-preview-range')
    expect(previewTileClass(play(1), { x: 2, y: 1 })).toBe('tile-preview-flash')
    expect(previewTileClass(play(2), { x: 2, y: 1 })).toBe('tile-preview-range')
    expect(previewTileClass(play(1), { x: 5, y: 5 })).toBeNull()
  })

  it('flashes the enemy who is acting along with its target, so you can see who is shooting (n)', () => {
    expect(previewTileClass(play(0), { x: 0, y: 1 })).toBeNull()
    expect(previewTileClass(play(1), { x: 0, y: 1 })).toBe('tile-preview-flash')
    expect(previewTileClass(play(2), { x: 0, y: 1 })).toBeNull()
    expect(previewTileClass(play(1, true), { x: 0, y: 1 })).toBe('tile-preview-flash-friendly')
  })

  it('is green for a heal or other help', () => {
    expect(previewTileClass(play(0, true), { x: 1, y: 1 })).toBe('tile-preview-range-friendly')
    expect(previewTileClass(play(1, true), { x: 2, y: 1 })).toBe('tile-preview-flash-friendly')
  })

  it('leaves every tile alone when nothing previews', () => {
    expect(previewTileClass(null, { x: 1, y: 1 })).toBeNull()
  })
})
