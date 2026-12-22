import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import { nextMode } from '../stateMachine'
import { makeEnemy, makePlayer } from './testAi'

const hero = makePlayer('a1', 0, 0)

describe('nextMode', () => {
  it('a plain enemy attacks', () => {
    const skeleton = makeEnemy('e1', 5, 0, ['brute'])
    expect(nextMode(makeTestBattle([hero, skeleton]), skeleton)).toBe('attacking')
  })

  it('a coward flees once down to a third of its HP', () => {
    const healthy = makeEnemy('e1', 5, 0, ['coward'], { hp: 9, maxHp: 12 })
    const hurt = { ...healthy, hp: 4 }
    expect(nextMode(makeTestBattle([hero, healthy]), healthy)).toBe('attacking')
    expect(nextMode(makeTestBattle([hero, hurt]), hurt)).toBe('fleeing')
  })

  it('a guardian guards while a vulnerable ally is alive, then attacks', () => {
    const guard = makeEnemy('e1', 5, 0, ['guardian'])
    const wizard = makeEnemy('e2', 6, 0, ['vulnerable'])
    expect(nextMode(makeTestBattle([hero, guard, wizard]), guard)).toBe('guarding')
    expect(nextMode(makeTestBattle([hero, guard, { ...wizard, hp: 0 }]), guard)).toBe('attacking')
  })

  it('a guardian does not count itself as the one to protect', () => {
    const both = makeEnemy('e1', 5, 0, ['guardian', 'vulnerable'])
    expect(nextMode(makeTestBattle([hero, both]), both)).toBe('attacking')
  })

  it('a skirmisher with a ranged attack keeps its distance', () => {
    const archer = makeEnemy('e1', 5, 0, ['skirmisher'], { attackRange: 3 })
    const swordsman = { ...archer, attackRange: 1 }
    expect(nextMode(makeTestBattle([hero, archer]), archer)).toBe('kiting')
    expect(nextMode(makeTestBattle([hero, swordsman]), swordsman)).toBe('attacking')
  })

  it('the rule with the higher priority wins: a hurt cowardly guardian flees', () => {
    const guard = makeEnemy('e1', 5, 0, ['guardian', 'coward'], { hp: 2, maxHp: 12 })
    const wizard = makeEnemy('e2', 6, 0, ['vulnerable'])
    expect(nextMode(makeTestBattle([hero, guard, wizard]), guard)).toBe('fleeing')
  })

  describe('a sentry', () => {
    const worm = makeEnemy('e1', 7, 5, ['sentry'])

    it('keeps waiting while nobody is near', () => {
      expect(nextMode(makeTestBattle([hero, worm]), worm)).toBe('waiting')
    })

    it('wakes up when an adventurer comes within 3 steps', () => {
      const near = makePlayer('a1', 5, 4)
      expect(nextMode(makeTestBattle([near, worm]), worm)).toBe('attacking')
    })

    it('wakes up when it gets hurt', () => {
      const hurt = { ...worm, hp: worm.maxHp - 1 }
      expect(nextMode(makeTestBattle([hero, hurt]), hurt)).toBe('attacking')
    })

    it('stays awake once woken, even if everyone walks away', () => {
      const awake = { ...worm, ai: { ...worm.ai!, mode: 'attacking' as const } }
      expect(nextMode(makeTestBattle([hero, awake]), awake)).toBe('attacking')
    })
  })
})
