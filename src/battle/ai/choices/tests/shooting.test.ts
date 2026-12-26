import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { distance, type Tile } from '../../../grid'
import { decideTurn } from '../../decideTurn'
import { behindGuardianTest, meleeReach } from '../shooterSafety'
import { makeEnemy, makePlayer, testMap } from '../../tests/testAi'

describe('a ranged enemy (shooting)', () => {
  it('stays put and shoots when an adventurer is already in range', () => {
    const plan = decideTurn(makeTestBattle([makePlayer('a1', 2, 0), makeEnemy('e1', 5, 0, ['brute'], { attackRange: 3 })]), 'e1')
    expect(plan).toEqual({ mode: 'shooting', moveTo: { x: 5, y: 0 }, targetId: 'a1' })
  })

  it('a skirmisher in range stays put too, instead of backing off, while nobody is next to it', () => {
    const plan = decideTurn(makeTestBattle([makePlayer('a1', 3, 0), makeEnemy('e1', 5, 0, ['skirmisher'], { attackRange: 3 })]), 'e1')
    expect(plan).toEqual({ mode: 'shooting', moveTo: { x: 5, y: 0 }, targetId: 'a1' })
  })

  it('walks only as far as it needs to get a shot', () => {
    const hero = makePlayer('a1', 2, 0)
    const plan = decideTurn(makeTestBattle([hero, makeEnemy('e1', 7, 0, ['brute'], { attackRange: 3 })]), 'e1')
    expect(plan.moveTo).toEqual({ x: 5, y: 0 })
    expect(plan.targetId).toBe('a1')
  })

  it('moves when a mountain blocks the shot, to the nearest tile with a clear line', () => {
    const battle = makeTestBattle([makePlayer('a1', 2, 0), makeEnemy('e1', 5, 0, ['brute'], { attackRange: 3 })], { map: testMap([{ x: 4, y: 0 }]) })
    const plan = decideTurn(battle, 'e1')
    expect(plan.moveTo).toEqual({ x: 4, y: 1 })
    expect(plan.targetId).toBe('a1')
  })

  it('never walks up next to an adventurer when a tile further back gives a shot', () => {
    // The mage hunter would love to shoot the caster, but the only tile in range of her is right
    // beside the brawler. So it shoots the brawler from a safe distance instead.
    const caster = makePlayer('caster', 2, 0, { spellPower: 5 })
    const brawler = makePlayer('brawler', 4, 1)
    const hunter = makeEnemy('e1', 7, 0, ['mage_hunter'], { attackRange: 2 })
    const plan = decideTurn(makeTestBattle([caster, brawler, hunter]), 'e1')
    expect(distance(plan.moveTo, brawler.tile)).toBeGreaterThan(1)
    expect(distance(plan.moveTo, caster.tile)).toBeGreaterThan(1)
    expect(plan.targetId).toBe('brawler')
  })

  it('goes for its favorite target when it can shoot them safely', () => {
    const caster = makePlayer('caster', 2, 0, { spellPower: 5 })
    const brawler = makePlayer('brawler', 4, 4)
    const hunter = makeEnemy('e1', 7, 0, ['mage_hunter'], { attackRange: 3 })
    expect(decideTurn(makeTestBattle([caster, brawler, hunter]), 'e1').targetId).toBe('caster')
  })

  it('prefers a tile behind a guardian, even if it means walking a little further', () => {
    const hero = makePlayer('a1', 0, 0)
    const rifle = makeEnemy('e1', 7, 0, ['brute'], { attackRange: 6 })
    const guard = makeEnemy('e2', 4, 1, ['guardian'])
    expect(decideTurn(makeTestBattle([hero, rifle]), 'e1').moveTo).toEqual({ x: 6, y: 0 })
    expect(decideTurn(makeTestBattle([hero, rifle, guard]), 'e1').moveTo).toEqual({ x: 5, y: 1 })
  })

  describe('across a lake (shots fly over it, but nobody can walk across)', () => {
    // A lake along row 2 from the left edge to column 5. The adventurer above it can't get round in one turn.
    const lakes = [0, 1, 2, 3, 4, 5].map((x): Tile => ({ x, y: 2 }))
    const battleWith = (moveRange: number) =>
      makeTestBattle([makePlayer('a1', 2, 0), makeEnemy('e1', 7, 2, ['brute'], { attackRange: 4, moveRange })], { map: testMap([], lakes) })

    it('prefers a tile the adventurer can’t walk up to next turn, even a longer walk away', () => {
      expect(decideTurn(battleWith(5), 'e1').moveTo).toEqual({ x: 3, y: 3 })
    })

    it('still takes a shot within their reach when no safe tile is close enough', () => {
      const plan = decideTurn(battleWith(3), 'e1')
      expect(plan.moveTo.y).toBeLessThan(2)
      expect(plan.targetId).toBe('a1')
    })
  })

  it('walks toward the target without shooting when no tile in reach gives a shot', () => {
    const hero = makePlayer('a1', 0, 0)
    const plan = decideTurn(makeTestBattle([hero, makeEnemy('e1', 7, 5, ['brute'], { attackRange: 3 })]), 'e1')
    expect(plan.mode).toBe('shooting')
    expect(distance(plan.moveTo, hero.tile)).toBe(12 - 3)
    expect(plan.targetId).toBeNull()
  })

  describe('with a minimum range (like a mortar, which can’t hit within 4 tiles)', () => {
    const mortarStats = { attackRange: 6, minAttackRange: 4, arcs: true }

    it('backs off to get the adventurer outside its minimum range, then fires', () => {
      const hero = makePlayer('a1', 1, 0)
      const plan = decideTurn(makeTestBattle([hero, makeEnemy('e1', 3, 0, ['brute'], mortarStats)]), 'e1')
      expect(distance(plan.moveTo, hero.tile)).toBeGreaterThanOrEqual(4)
      expect(plan.targetId).toBe('a1')
    })

    it('stays and fires when the adventurer is between its minimum and maximum range', () => {
      const plan = decideTurn(makeTestBattle([makePlayer('a1', 1, 0), makeEnemy('e1', 6, 0, ['brute'], mortarStats)]), 'e1')
      expect(plan.moveTo).toEqual({ x: 6, y: 0 })
      expect(plan.targetId).toBe('a1')
    })
  })
})

describe('a rifleman (can’t move and shoot)', () => {
  const rifleStats = { attackRange: 5, cantMoveAndShoot: true }

  it('does not move when it can already shoot', () => {
    const plan = decideTurn(makeTestBattle([makePlayer('a1', 2, 0), makeEnemy('e1', 6, 0, ['skirmisher', 'vulnerable'], rifleStats)]), 'e1')
    expect(plan).toEqual({ mode: 'shooting', moveTo: { x: 6, y: 0 }, targetId: 'a1' })
  })

  it('shoots rather than backing away, even with an adventurer next to it', () => {
    const plan = decideTurn(makeTestBattle([makePlayer('a1', 5, 0), makeEnemy('e1', 6, 0, ['skirmisher'], rifleStats)]), 'e1')
    expect(plan.moveTo).toEqual({ x: 6, y: 0 })
    expect(plan.targetId).toBe('a1')
  })

  it('walks just far enough to get a shot next turn, and holds its fire this turn', () => {
    const plan = decideTurn(makeTestBattle([makePlayer('a1', 0, 0), makeEnemy('e1', 7, 0, ['skirmisher'], rifleStats)]), 'e1')
    expect(plan.moveTo).toEqual({ x: 5, y: 0 })
    expect(plan.targetId).toBeNull()
  })
})

describe('meleeReach', () => {
  it('is every tile an adventurer can walk to next turn, plus the tiles beside those', () => {
    const hero = makePlayer('a1', 0, 0, { moveRange: 1 })
    const reach = meleeReach(makeTestBattle([hero]))
    // Walkable: (0,0), (1,0), (0,1). Beside those: (2,0), (1,1), (0,2).
    expect([...reach].sort()).toEqual(['0,0', '0,1', '0,2', '1,0', '1,1', '2,0'])
  })

  it('leaves out adventurers who have fallen', () => {
    expect(meleeReach(makeTestBattle([makePlayer('a1', 0, 0, { hp: 0 })])).size).toBe(0)
  })
})

describe('behindGuardianTest', () => {
  const hero = makePlayer('a1', 0, 2)
  const archer = makeEnemy('e1', 7, 2, ['brute'], { attackRange: 3 })

  it('is true for a tile just past a guardian on the way from the adventurer', () => {
    const guard = makeEnemy('g1', 4, 2, ['guardian'])
    const isBehind = behindGuardianTest(makeTestBattle([hero, archer, guard]), archer)
    expect(isBehind({ x: 5, y: 2 })).toBe(true)
    expect(isBehind({ x: 6, y: 2 })).toBe(true)
  })

  it('is false in front of the guardian, on the guardian itself, or too far behind it', () => {
    const guard = makeEnemy('g1', 4, 2, ['guardian'])
    const isBehind = behindGuardianTest(makeTestBattle([hero, archer, guard]), archer)
    expect(isBehind({ x: 3, y: 2 })).toBe(false)
    expect(isBehind(guard.tile)).toBe(false)
    expect(isBehind({ x: 7, y: 2 })).toBe(false)
  })

  it('is always false with no guardian on its side', () => {
    const isBehind = behindGuardianTest(makeTestBattle([hero, archer]), archer)
    expect(isBehind({ x: 5, y: 2 })).toBe(false)
  })
})
