import { describe, expect, it } from 'vitest'
import { describeAbility } from '../abilities'
import { findUnit } from '../battleState'
import { breathSquare, breathTargets, breatheFire, BREATH_DIRECTIONS } from '../flameBreath'
import { FLAME_BREATH_SIZE } from '../../config/dragon'
import { fixedDice } from './testDice'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

const hero = (id: string, x: number, y: number, more = {}) => makeTestUnit({ id, name: id, tile: { x, y }, hp: 20, maxHp: 20, resistance: 0, ...more })
const dragon = (x: number, y: number, more = {}) =>
  makeTestUnit({ id: 'boss', name: 'Naeruhn', side: 'enemy', kind: 'dragon', tile: { x, y }, spellPower: 4, ability: { kind: 'flameBreath', size: FLAME_BREATH_SIZE }, ...more })

describe('the flame breath square', () => {
  it('is the 3 x 3 square right next to the dragon, on the side it breathes to', () => {
    const map = makeTestBattle([]).map
    const right = breathSquare(map, { x: 2, y: 2 }, 'right', 3)
    expect(right).toHaveLength(9)
    // Columns 3 to 5, rows 1 to 3: touching the dragon, centred on its row.
    expect(right).toContainEqual({ x: 3, y: 1 })
    expect(right).toContainEqual({ x: 5, y: 3 })
    expect(right).not.toContainEqual({ x: 2, y: 2 })
    const up = breathSquare(map, { x: 2, y: 4 }, 'up', 3)
    expect(up).toContainEqual({ x: 1, y: 3 })
    expect(up).toContainEqual({ x: 3, y: 1 })
  })

  it('leaves out the tiles off the edge of the map', () => {
    const map = makeTestBattle([]).map
    expect(breathSquare(map, { x: 0, y: 0 }, 'left', 3)).toEqual([])
    // Breathing down from the top left corner: only the columns 0 and 1 are on the map.
    expect(breathSquare(map, { x: 0, y: 0 }, 'down', 3)).toHaveLength(6)
  })

  it('can go up, right, down or left', () => {
    expect(BREATH_DIRECTIONS).toEqual(['up', 'right', 'down', 'left'])
  })
})

describe('who the flame breath hits', () => {
  it('is every standing hero in the square, and nobody outside it or on the dragon’s side', () => {
    const minion = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 4, y: 2 } })
    const battle = makeTestBattle([dragon(2, 2), hero('a1', 3, 2), hero('a2', 5, 3), hero('a3', 6, 2), hero('a4', 4, 1, { hp: 0 }), minion])
    const hit = breathTargets(battle, findUnit(battle, 'boss')!, { x: 2, y: 2 }, 'right').map((unit) => unit.id)
    expect(hit).toEqual(['a1', 'a2'])
  })
})

describe('breathing fire', () => {
  it('burns every hero in the square with fire (magic: resistance cuts it, nobody dodges)', () => {
    // Spell power 4 + base 3 = 7, minus each hero's resistance. A middle roll (0.5) keeps it at 7.
    const battle = makeTestBattle([dragon(2, 2), hero('a1', 3, 2, { agility: 20 }), hero('a2', 5, 3, { resistance: 2 }), hero('a3', 6, 2)])
    const after = breatheFire(battle, 'boss', 'right', fixedDice(0.5), false)
    expect(findUnit(after, 'a1')!.hp).toBe(13)
    expect(findUnit(after, 'a2')!.hp).toBe(15)
    expect(findUnit(after, 'a3')!.hp).toBe(20)
    expect(after.log.some((line) => line.includes('Naeruhn breathes fire'))).toBe(true)
  })

  it('is halved for the party while they are shielded', () => {
    const battle = makeTestBattle([dragon(2, 2), hero('a1', 3, 2)])
    const after = breatheFire(battle, 'boss', 'right', fixedDice(0.5), true)
    expect(findUnit(after, 'a1')!.hp).toBe(16)
  })

  it('says who fell, and the battle is lost when the last hero burns', () => {
    const battle = makeTestBattle([dragon(2, 2), hero('a1', 3, 2, { hp: 3 })])
    const after = breatheFire(battle, 'boss', 'right', fixedDice(0.5), false)
    expect(after.log).toContain('a1 falls.')
    expect(after.result).toBe('lost')
  })

  it('does nothing for a unit without the flame breath', () => {
    const battle = makeTestBattle([dragon(2, 2, { ability: null }), hero('a1', 3, 2)])
    expect(breatheFire(battle, 'boss', 'right', fixedDice(0.5), false)).toBe(battle)
  })

  it('has a line for the Info tab', () => {
    expect(describeAbility({ kind: 'flameBreath', size: 3 })).toContain('3 x 3')
  })
})
