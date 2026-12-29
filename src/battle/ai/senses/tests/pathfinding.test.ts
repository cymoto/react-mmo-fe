import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import type { BattleMap } from '../../../grid'
import type { BattleUnit } from '../../../units'
import { stepsToHit, stepsToHitFromHere } from '../pathfinding'
import { makeEnemy, makePlayer, testMap } from '../../tests/testAi'

const target = makePlayer('a1', 0, 0)
const skeleton = makeEnemy('e1', 4, 0, ['brute'])
/** A wall down column 2 with a gap only at the bottom row. */
const wallWithBottomGap = testMap([0, 1, 2, 3, 4].map((y) => ({ x: 2, y })))
/** Walls that shut in the top-left corner, where the target stands. */
const shutIn = testMap([{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }])
/** A one-tile corridor along the top row. */
const corridor = testMap([1, 2, 3, 4, 5, 6, 7].map((x) => ({ x, y: 1 })))
const inCorridor = makeEnemy('e1', 7, 0, ['brute'])

// Each row: a battle, and how many steps the enemy e1 needs before it can hit the target.
// stepsToHit counts from any tile; stepsToHitFromHere is the same count from where
// e1 stands (it just stops searching once it gets there), so both must agree.
type Case = { name: string; units: BattleUnit[]; map?: BattleMap; steps: number }
const cases: Case[] = [
  { name: 'walks up next to the target on an open map', units: [target, skeleton], steps: 3 },
  { name: 'is 0 when it can already hit from where it stands', units: [target, makeEnemy('e1', 3, 0, ['brute'], { attackRange: 3 })], steps: 0 },
  { name: 'finds the way around walls', units: [target, skeleton], map: wallWithBottomGap, steps: 13 },
  { name: 'is Infinity when walls shut the target in', units: [target, skeleton], map: shutIn, steps: Infinity },
  { name: 'an adventurer standing in a corridor blocks the way', units: [target, makePlayer('a2', 3, 0), inCorridor], map: corridor, steps: Infinity },
  { name: 'an ally standing in a corridor can be walked past', units: [target, makeEnemy('e2', 3, 0, ['brute']), inCorridor], map: corridor, steps: 6 },
]

describe('stepsToHit and stepsToHitFromHere', () => {
  it.each(cases)('$name', ({ units, map, steps }) => {
    const battle = makeTestBattle(units, map ? { map } : {})
    const unit = battle.units.find((one) => one.id === 'e1')!
    expect(stepsToHit(battle, unit, target)(unit.tile)).toBe(steps)
    expect(stepsToHitFromHere(battle, unit, target)).toBe(steps)
  })
})
