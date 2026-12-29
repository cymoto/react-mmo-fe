import { describe, expect, it } from 'vitest'
import { startingBrain } from '../../ai/brain'
import { findUnit } from '../../battleState'
import { facingOf } from '../../board/facing'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'
import { walkAndRemember } from '../enemyWalk'

const hero = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 1, y: 2 } })
const sentry = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 5, y: 2 }, ai: startingBrain(['sentry']) })

describe('walkAndRemember', () => {
  const battle = makeTestBattle([hero, sentry])

  it('moves the enemy to the planned tile and saves the mode it acted in', () => {
    const { battle: after, enemy } = walkAndRemember(battle, sentry, { mode: 'attacking', moveTo: { x: 2, y: 2 }, targetId: 'a1' })
    expect(enemy.tile).toEqual({ x: 2, y: 2 })
    expect(findUnit(after, 'e1')!.ai!.mode).toBe('attacking')
  })

  it('turns toward the target it is about to hit', () => {
    const { enemy } = walkAndRemember(battle, sentry, { mode: 'attacking', moveTo: { x: 0, y: 2 }, targetId: 'a1' })
    // It walked left past the hero, then turned back right to face them.
    expect(facingOf(enemy)).toBe('right')
  })

  it('turns the way the dragon breathes', () => {
    const { enemy } = walkAndRemember(battle, sentry, { mode: 'attacking', moveTo: { x: 5, y: 2 }, targetId: null, breath: 'right' })
    expect(facingOf(enemy)).toBe('right')
  })

  it('logs a sentry waking up', () => {
    const { battle: after } = walkAndRemember(battle, sentry, { mode: 'attacking', moveTo: { x: 5, y: 2 }, targetId: null })
    expect(after.log).toContain('Skeleton notices you!')
  })
})
