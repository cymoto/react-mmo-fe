/**
 * The Lich of Ehramast's summon (see summon.ts): on each of its turns it
 * raises thralls on the open tiles around it, up to a cap on living thralls.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { describeAbility } from '../../descriptions/abilityText'
import { type EnemyAbility } from '../abilities'
import { findUnit, livingUnits, type Battle } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { tileKey } from '../../grid'
import { raiseThralls, summonTiles } from '../summon'
import { enemyUnit } from '../../enemies/enemyUnits'
import { makeTestBattle } from '../../tests/testBattle'
import { makeHeroAt, makeTestUnit } from '../../tests/testUnit'
import { recordWalk } from '../../scenes/enemyWalks'

const RAISE: EnemyAbility = { kind: 'summon', summons: 'thrall', perTurn: 2, maxLiving: 6, reach: 2 }

/** The lich for these tests, standing at x, y (far from the heroes unless a test moves them). */
const lichAt = (x: number, y: number, ability: EnemyAbility = RAISE) =>
  makeTestUnit({ id: 'boss', name: 'Lich of Ehramast', side: 'enemy', kind: 'lich', tile: { x, y }, hp: 40, maxHp: 40, attackRange: 1, ability })


/** The thralls standing in the battle. */
const thralls = (battle: Battle) => livingUnits(battle, 'enemy').filter((unit) => unit.kind === 'thrall')

describe('summonTiles', () => {
  it('lists the open tiles next to the summoner first, then those further out, up to its reach', () => {
    const battle = makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 0)])
    const tiles = summonTiles(battle, findUnit(battle, 'boss')!)
    expect(tiles.slice(0, 4).map(tileKey).sort()).toEqual(['3,3', '4,2', '4,4', '5,3'])
    expect(tiles.every((tile) => Math.abs(tile.x - 4) + Math.abs(tile.y - 3) <= 2)).toBe(true)
    // 4 tiles 1 step away and 8 tiles 2 steps away, all on the map.
    expect(tiles).toHaveLength(12)
  })

  it('skips tiles with someone on them, mountains, lakes and tiles off the map', () => {
    const map = { cols: 8, rows: 6, walls: [{ x: 1, y: 0 }], lakes: [{ x: 0, y: 1 }], forests: [] }
    const battle = makeTestBattle([lichAt(0, 0), makeHeroAt('a1', 1, 1)], { map })
    const keys = summonTiles(battle, findUnit(battle, 'boss')!).map(tileKey)
    // Next to it: 1,0 is a mountain and 0,1 a lake. Two steps out: 1,1 has a hero on it.
    expect(keys).toEqual(['2,0', '0,2'])
  })
})

describe('raiseThralls', () => {
  it('raises 2 thralls on open tiles next to the lich, at full HP, on its side, and says so', () => {
    const battle = makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 0)])
    const after = raiseThralls(battle, 'boss')
    const raised = thralls(after)
    expect(raised).toHaveLength(2)
    for (const thrall of raised) {
      expect(thrall.side).toBe('enemy')
      expect(thrall.name).toBe('Thrall')
      expect(thrall.hp).toBe(thrall.maxHp)
      expect(Math.abs(thrall.tile.x - 4) + Math.abs(thrall.tile.y - 3)).toBe(1)
    }
    expect(new Set(raised.map((thrall) => tileKey(thrall.tile))).size).toBe(2)
    expect(after.log).toContain('Lich of Ehramast raises 2 thralls from the ground!')
  })

  it("marks each thrall to show only once the lich's walk and the scenes before the raise have played", () => {
    const walked = recordWalk(makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 0)], { nextSceneId: 3 }), 'boss', [{ x: 5, y: 3 }, { x: 4, y: 3 }], 'left')
    for (const thrall of thralls(raiseThralls(walked, 'boss'))) expect(thrall.appearsAfter).toEqual({ walk: 1, scene: 2 })
  })

  it('gives every thrall its own id, even after earlier ones fell', () => {
    const once = raiseThralls(makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 0)]), 'boss')
    const fallen = { ...once, units: once.units.map((unit) => (unit.kind === 'thrall' ? { ...unit, hp: 0 } : unit)) }
    const twice = raiseThralls(fallen, 'boss')
    const ids = twice.units.map((unit) => unit.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(twice.units.filter((unit) => unit.kind === 'thrall')).toHaveLength(4)
  })

  it('goes further out when every tile next to it is taken', () => {
    const boxedIn = [makeHeroAt('a1', 3, 3), makeHeroAt('a2', 5, 3), makeHeroAt('a3', 4, 2), makeHeroAt('a4', 4, 4)]
    const after = raiseThralls(makeTestBattle([lichAt(4, 3), ...boxedIn]), 'boss')
    const raised = thralls(after)
    expect(raised).toHaveLength(2)
    for (const thrall of raised) expect(Math.abs(thrall.tile.x - 4) + Math.abs(thrall.tile.y - 3)).toBe(2)
  })

  it('raises only as many as there is room for, and none (with no log line) when there is no room', () => {
    const map = { cols: 2, rows: 1, walls: [], lakes: [], forests: [] }
    const oneRoom = raiseThralls(makeTestBattle([lichAt(0, 0)], { map }), 'boss')
    expect(thralls(oneRoom)).toHaveLength(1)
    expect(oneRoom.log).toContain('Lich of Ehramast raises a thrall from the ground!')
    const noRoom = raiseThralls(oneRoom, 'boss')
    expect(noRoom.units).toHaveLength(oneRoom.units.length)
    expect(noRoom.log).toEqual(oneRoom.log)
  })

  it('stops at the cap on living thralls, but fallen thralls make room for new ones', () => {
    const fiveStanding = [0, 1, 2, 3, 4].map((x) => enemyUnit('thrall', `old${x}`, { x, y: 0 }))
    const battle = makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 5), ...fiveStanding])
    expect(thralls(raiseThralls(battle, 'boss'))).toHaveLength(6)
    const capped = makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 5), ...fiveStanding, enemyUnit('thrall', 'old5', { x: 5, y: 0 })])
    expect(raiseThralls(capped, 'boss')).toEqual(capped)
    const oneFell = { ...capped, units: capped.units.map((unit) => (unit.id === 'old0' ? { ...unit, hp: 0 } : unit)) }
    expect(thralls(raiseThralls(oneFell, 'boss'))).toHaveLength(6)
  })

  it('raises thralls at the challenge rating its ability carries (CR 1 when it carries none)', () => {
    const atCr1 = thralls(raiseThralls(makeTestBattle([lichAt(4, 3), makeHeroAt('a1', 0, 0)]), 'boss'))[0]
    const atCr3 = thralls(raiseThralls(makeTestBattle([lichAt(4, 3, { ...RAISE, challengeRating: 3 }), makeHeroAt('a1', 0, 0)]), 'boss'))[0]
    expect(atCr1.maxHp).toBe(enemyUnit('thrall', 'x', { x: 0, y: 0 }).maxHp)
    expect(atCr3.maxHp).toBeGreaterThan(atCr1.maxHp)
    expect(atCr3.attack).toBeGreaterThan(atCr1.attack)
  })

  it('does nothing for an enemy without the summon ability, or a fallen lich', () => {
    const plain = makeTestBattle([makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 4, y: 3 } }), makeHeroAt('a1', 0, 0)])
    expect(raiseThralls(plain, 'e1')).toEqual(plain)
    const fallen = makeTestBattle([{ ...lichAt(4, 3), hp: 0 }, makeHeroAt('a1', 0, 0)])
    expect(raiseThralls(fallen, 'boss')).toEqual(fallen)
  })
})

describe('the lich on the enemy turn', () => {
  it('raises 2 thralls each enemy turn; new thralls wait until the next enemy turn to act', () => {
    // The hero is far off, so the lich just walks toward them and raises thralls.
    const battle = makeTestBattle([lichAt(7, 3), makeHeroAt('a1', 0, 0)])
    const first = runEnemyPhase(battle, new SeededDice(4))
    const raised = thralls(first)
    expect(raised).toHaveLength(2)
    // They act from the next enemy turn: this turn they stand where they were raised.
    const lich = findUnit(first, 'boss')!
    for (const thrall of raised) expect(Math.abs(thrall.tile.x - lich.tile.x) + Math.abs(thrall.tile.y - lich.tile.y)).toBeLessThanOrEqual(2)
    const second = runEnemyPhase({ ...first, scenes: [] }, new SeededDice(5))
    expect(thralls(second)).toHaveLength(4)
    // The first two thralls walked toward the hero on the second enemy turn.
    for (const thrall of raised) expect(findUnit(second, thrall.id)!.tile).not.toEqual(thrall.tile)
  })
})

describe('describeAbility', () => {
  it('explains the summon with its numbers', () => {
    expect(describeAbility(RAISE)).toBe(
      'Raise the dead: on each of its turns, raises 2 thralls on open tiles next to it (or up to 2 tiles away), until 6 of its thralls are standing. A new thrall acts from the next enemy turn',
    )
  })
})
