import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import type { AiMode } from '../../brain'
import { PLANNERS } from '../modePlanners'
import { MODE_RULES } from '../stateMachine'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('PLANNERS', () => {
  it('has a planner for every mode the state machine can pick, and for waiting', () => {
    const modes: AiMode[] = ['waiting', ...MODE_RULES.map((rule) => rule.mode)]
    expect(Object.keys(PLANNERS).sort()).toEqual([...new Set(modes)].sort())
  })

  it('every planner says which mode it planned for', () => {
    const battle = makeTestBattle([makePlayer('a1', 0, 0), makeEnemy('e1', 6, 3, ['brute'], { attackRange: 3 })])
    const unit = battle.units[1]
    // Holding and guarding need a guardian with allies, so they're tested in holding.test.ts and decideTurn.test.ts.
    for (const mode of ['waiting', 'attacking', 'shooting', 'kiting', 'fleeing'] as const) {
      expect(PLANNERS[mode](battle, unit, unit.moveRange).mode).toBe(mode)
    }
  })

  it('a waiting enemy stays where it is', () => {
    const battle = makeTestBattle([makePlayer('a1', 0, 0), makeEnemy('e1', 6, 3, ['sentry'])])
    expect(PLANNERS.waiting(battle, battle.units[1], 3)).toEqual({ mode: 'waiting', moveTo: { x: 6, y: 3 }, targetId: null })
  })
})
