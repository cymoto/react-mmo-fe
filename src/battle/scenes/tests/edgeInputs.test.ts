/**
 * Edge inputs for fight scenes and their effect plans: a scene with no one
 * affected, a card that opens at time 0, and a named result for a unit that
 * isn't on the battle any more.
 *
 * Why: the fight card plays these plans against a browser clock, so every
 * time in a plan must be a real number, never below 0, and in order. And a
 * scene must never break the battle for a unit it can't find (a thrown error
 * while drawing blanks the whole page).
 */
import { describe, expect, it } from 'vitest'
import { planSceneEffect } from '../sceneEffects'
import { withChangesScene } from '../scenes'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

/** Every time in a plan, in the order they happen. */
const timesOf = (plan: { startMs: number; arriveMs: number; endMs: number }) => [plan.startMs, plan.arriveMs, plan.endMs]

describe('planSceneEffect with edge inputs', () => {
  const sword = { weapon: 'short-sword', kind: 'adventurer', attackRange: 1 }
  const bow = { weapon: 'hunting-bow', kind: 'adventurer', attackRange: 3 }

  it('plans an attack with nobody affected without breaking (an empty target list)', () => {
    const plan = planSceneEffect({ action: 'attacks', actorId: 'a1', results: [] }, sword, 350)
    expect(plan?.targets).toEqual([])
  })

  it('with the card opening at time 0, every time is a finite number, not below 0, and in order', () => {
    for (const actor of [sword, bow]) {
      const plan = planSceneEffect({ action: 'attacks', actorId: 'a1', results: [{ unitId: 'e1', change: 'hit', amount: 3 }] }, actor, 0)!
      const times = timesOf(plan)
      expect(times.every((ms) => Number.isFinite(ms) && ms >= 0)).toBe(true)
      expect([...times].sort((a, b) => a - b)).toEqual(times)
    }
  })

  it('gives nothing (null), not an error, for an action it has never heard of or an empty one', () => {
    expect(planSceneEffect({ action: 'juggles', actorId: 'a1', results: [] }, sword, 350)).toBeNull()
    expect(planSceneEffect({ action: '', actorId: 'a1', results: [] }, sword, 350)).toBeNull()
  })
})

describe('withChangesScene with edge inputs', () => {
  const hero = makeTestUnit({ id: 'a1', tile: { x: 0, y: 0 } })

  it('adds no scene, and keeps the battle as it was, when nobody changed', () => {
    const battle = makeTestBattle([hero])
    expect(withChangesScene(battle, battle, 'a1', 'attacks')).toBe(battle)
  })

  it('does not break when a named result is for a unit no longer on the battle (it uses plains for the background)', () => {
    const battle = makeTestBattle([hero])
    const after = withChangesScene(battle, battle, 'a1', 'attacks', [{ unitId: 'gone', change: 'hit', amount: 2 }])
    expect(after.scenes).toHaveLength(1)
    expect(after.scenes[0].terrain).toBe('plains')
  })
})
