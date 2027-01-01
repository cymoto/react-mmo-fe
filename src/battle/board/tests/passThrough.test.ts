/**
 * Passing through units (the chaos siren): she can walk through tiles where heroes, troops and
 * other enemies stand, but must stop on an empty tile, and carts and doors still block her.
 */
import { describe, expect, it } from 'vitest'
import { moveTargets } from '../../battleState'
import { tileKey } from '../../grid'
import { stepsToHitFromHere } from '../../ai/senses/pathfinding'
import { blocksWalkingFor, structureUnit } from '../structures'
import { makeTestBattle } from '../../tests/testBattle'
import { makeEnemyAt, makeHeroAt } from '../../tests/testUnit'

const siren = (x: number, y: number, moveRange = 2) => makeEnemyAt('siren', x, y, { passesThroughUnits: true, moveRange })

/** A wall of heroes down column 1 of the test map, from the top to the bottom. */
const heroWall = () => [0, 1, 2, 3, 4, 5].map((y) => makeHeroAt(`h${y}`, 1, y))

describe('blocksWalkingFor with passesThroughUnits', () => {
  it.each([
    { name: 'lets her walk past the other side', standing: makeHeroAt('a1', 0, 0), walker: siren(1, 0), blocks: false },
    { name: 'still blocks a plain enemy', standing: makeHeroAt('a1', 0, 0), walker: makeEnemyAt('e1', 1, 0), blocks: true },
    { name: 'still blocks her at a cart', standing: structureUnit('cart', 'cart', { x: 0, y: 0 }), walker: siren(1, 0), blocks: true },
    { name: 'still blocks her at a door', standing: structureUnit('door', 'd1', { x: 0, y: 0 }), walker: siren(1, 0), blocks: true },
  ])('$name', ({ standing, walker, blocks }) => {
    expect(blocksWalkingFor(standing, walker)).toBe(blocks)
  })
})

describe('moveTargets for a unit that passes through units', () => {
  it('walks straight through a wall of heroes to the far side, but never stops on a tile where someone stands', () => {
    const reachable = moveTargets(makeTestBattle([...heroWall(), siren(2, 2)]), siren(2, 2))
    expect(reachable.has(tileKey({ x: 0, y: 2 }))).toBe(true)
    expect(reachable.has(tileKey({ x: 1, y: 2 }))).toBe(false)
  })

  it('a plain enemy is stopped by the same wall', () => {
    const plain = makeEnemyAt('e1', 2, 2, { moveRange: 2 })
    expect(moveTargets(makeTestBattle([...heroWall(), plain]), plain).has(tileKey({ x: 0, y: 2 }))).toBe(false)
  })

  it('walks through its own allies too, and the AI paths see the way through', () => {
    const behindWall = makeHeroAt('target', 0, 2)
    const others = [0, 1, 3, 4, 5].map((y) => makeHeroAt(`h${y}`, 1, y))
    const ally = makeEnemyAt('ally', 1, 2)
    const flier = siren(3, 2, 8)
    const battle = makeTestBattle([behindWall, ...others, ally, flier])
    // From (3, 2) she must get to a tile next to the target at (0, 2): (0, 1) or (0, 3), through the line at column 1.
    expect(stepsToHitFromHere(battle, flier, behindWall)).toBe(4)
  })
})
