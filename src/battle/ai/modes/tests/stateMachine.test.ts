import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { findUnit, type Battle } from '../../../battleState'
import { MODE_RULES, nextMode } from '../stateMachine'
import { makeEnemy, makePlayer, mapWithGaps, moveUnit, playEnemyTurn } from '../../tests/testAi'

const hero = makePlayer('a1', 0, 0)

/** A line of mountains down column 3 with one gap at row 2, so the left and right halves meet only there. */
const gapMap = mapWithGaps([2])

/** The mode a unit is in, as saved on it after its turn. */
const modeOf = (battle: Battle, id: string) => findUnit(battle, id)!.ai!.mode

/** The same battle with one unit's HP changed. */
const withHp = (battle: Battle, id: string, hp: number): Battle => ({
  ...battle,
  units: battle.units.map((unit) => (unit.id === id ? { ...unit, hp } : unit)),
})

describe('MODE_RULES', () => {
  it('ranks the modes: waiting (a sleeping sentry), resting, fleeing, then holding a gap, guarding, charging, kiting, shooting, and attacking last', () => {
    const byPriority = [...MODE_RULES].sort((a, b) => b.priority - a.priority).map((rule) => rule.mode)
    expect(byPriority).toEqual(['waiting', 'resting', 'fleeing', 'holding', 'guarding', 'charging', 'kiting', 'shooting', 'attacking'])
  })

  it('always has a rule that applies (attacking), so every enemy gets a mode', () => {
    const fallback = MODE_RULES.find((rule) => rule.mode === 'attacking')!
    expect(fallback.applies(makeTestBattle([hero]), hero)).toBe(true)
  })
})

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

  describe('a guardian', () => {
    it('guards while a vulnerable ally is alive, then attacks', () => {
      const guard = makeEnemy('e1', 5, 0, ['guardian'])
      const wizard = makeEnemy('e2', 6, 0, ['vulnerable'])
      expect(nextMode(makeTestBattle([hero, guard, wizard]), guard)).toBe('guarding')
      expect(nextMode(makeTestBattle([hero, guard, { ...wizard, hp: 0 }]), guard)).toBe('attacking')
    })

    it('does not count itself as the one to protect', () => {
      const both = makeEnemy('e1', 5, 0, ['guardian', 'vulnerable'])
      expect(nextMode(makeTestBattle([hero, both]), both)).toBe('attacking')
    })

    it('guards a ranged ally too, even one without the vulnerable tag, but not a melee one', () => {
      const guard = makeEnemy('e1', 5, 0, ['guardian'])
      const troll = makeEnemy('e2', 6, 0, ['skirmisher'], { attackRange: 3 })
      const brute = makeEnemy('e2', 6, 0, ['brute'])
      expect(nextMode(makeTestBattle([hero, guard, troll]), guard)).toBe('guarding')
      expect(nextMode(makeTestBattle([hero, guard, brute]), guard)).toBe('attacking')
    })

    it('holds the gap when one lies between the adventurers and its ally', () => {
      const guard = makeEnemy('e1', 5, 3, ['guardian'])
      const archer = makeEnemy('e2', 6, 2, ['vulnerable'], { attackRange: 3 })
      expect(nextMode(makeTestBattle([makePlayer('a1', 0, 2), guard, archer], { map: gapMap }), guard)).toBe('holding')
    })

    it('guards the usual way on an open map with no gap to hold', () => {
      const guard = makeEnemy('e1', 5, 3, ['guardian'])
      const archer = makeEnemy('e2', 6, 2, ['vulnerable'], { attackRange: 3 })
      expect(nextMode(makeTestBattle([makePlayer('a1', 0, 2), guard, archer]), guard)).toBe('guarding')
    })

    it('flees instead of holding once a cowardly guardian is badly hurt (the higher priority wins)', () => {
      const guard = makeEnemy('e1', 5, 3, ['guardian', 'coward'], { hp: 2, maxHp: 12 })
      const archer = makeEnemy('e2', 6, 2, ['vulnerable'], { attackRange: 3 })
      expect(nextMode(makeTestBattle([makePlayer('a1', 0, 2), guard, archer], { map: gapMap }), guard)).toBe('fleeing')
    })

    it('flees instead of guarding once a cowardly guardian is badly hurt', () => {
      const guard = makeEnemy('e1', 5, 0, ['guardian', 'coward'], { hp: 2, maxHp: 12 })
      const wizard = makeEnemy('e2', 6, 0, ['vulnerable'])
      expect(nextMode(makeTestBattle([hero, guard, wizard]), guard)).toBe('fleeing')
    })
  })

  describe('a ranged enemy', () => {
    it('shoots, while a melee enemy with the same tags attacks', () => {
      const archer = makeEnemy('e1', 5, 0, ['brute'], { attackRange: 3 })
      const swordsman = { ...archer, attackRange: 1 }
      expect(nextMode(makeTestBattle([hero, archer]), archer)).toBe('shooting')
      expect(nextMode(makeTestBattle([hero, swordsman]), swordsman)).toBe('attacking')
    })

    it('a skirmisher shoots while nobody is close, and kites once an adventurer is next to it', () => {
      const archer = makeEnemy('e1', 5, 0, ['skirmisher'], { attackRange: 3 })
      expect(nextMode(makeTestBattle([hero, archer]), archer)).toBe('shooting')
      expect(nextMode(makeTestBattle([makePlayer('a1', 4, 0), archer]), archer)).toBe('kiting')
    })

    it('never kites without the skirmisher tag', () => {
      const archer = makeEnemy('e1', 5, 0, ['brute'], { attackRange: 3 })
      expect(nextMode(makeTestBattle([makePlayer('a1', 4, 0), archer]), archer)).toBe('shooting')
    })

    it('a melee skirmisher just attacks', () => {
      const fencer = makeEnemy('e1', 5, 0, ['skirmisher'])
      expect(nextMode(makeTestBattle([makePlayer('a1', 4, 0), fencer]), fencer)).toBe('attacking')
    })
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

    it('a ranged sentry wakes up into shooting', () => {
      const turret = makeEnemy('e1', 7, 5, ['sentry'], { attackRange: 3 })
      expect(nextMode(makeTestBattle([makePlayer('a1', 5, 4), turret]), turret)).toBe('shooting')
    })
  })
})

describe('mode changes over several turns', () => {
  it('a sentry goes from waiting to attacking when an adventurer walks up, and stays awake', () => {
    let battle = makeTestBattle([hero, makeEnemy('e1', 7, 5, ['sentry'])])
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('waiting')
    battle = playEnemyTurn(moveUnit(battle, 'a1', 6, 4), 'e1')
    expect(modeOf(battle, 'e1')).toBe('attacking')
    battle = playEnemyTurn(moveUnit(battle, 'a1', 0, 0), 'e1')
    expect(modeOf(battle, 'e1')).toBe('attacking')
  })

  it('a guardian holds the gap, guards once an adventurer is past it, and attacks once its ally falls', () => {
    const guard = makeEnemy('e1', 5, 3, ['guardian'])
    const archer = makeEnemy('e2', 7, 2, ['vulnerable'], { attackRange: 3 })
    let battle = makeTestBattle([makePlayer('a1', 0, 2), guard, archer], { map: gapMap })

    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('holding')
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('holding')

    // The adventurer is now on the archer's side of the mountains: there's no gap left to hold.
    battle = playEnemyTurn(moveUnit(battle, 'a1', 5, 5), 'e1')
    expect(modeOf(battle, 'e1')).toBe('guarding')

    battle = playEnemyTurn(withHp(battle, 'e2', 0), 'e1')
    expect(modeOf(battle, 'e1')).toBe('attacking')
  })

  it('a skirmisher goes from shooting to kiting when an adventurer runs up, and back once it got away', () => {
    let battle = makeTestBattle([makePlayer('a1', 2, 0), makeEnemy('e1', 5, 0, ['skirmisher'], { attackRange: 3 })])
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('shooting')

    battle = playEnemyTurn(moveUnit(battle, 'a1', 4, 0), 'e1')
    expect(modeOf(battle, 'e1')).toBe('kiting')
    // It backed off, so next turn nobody is next to it and it just shoots.
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('shooting')
  })

  it('a coward goes from attacking to fleeing once badly hurt', () => {
    let battle = makeTestBattle([hero, makeEnemy('e1', 5, 0, ['coward'], { hp: 12, maxHp: 12 })])
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('attacking')
    battle = playEnemyTurn(withHp(battle, 'e1', 3), 'e1')
    expect(modeOf(battle, 'e1')).toBe('fleeing')
  })

  it('a coward keeps fleeing while badly hurt, and stops to fight again once healed above the flee line', () => {
    let battle = makeTestBattle([hero, makeEnemy('e1', 5, 0, ['coward'], { hp: 3, maxHp: 12 })])
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('fleeing')
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('fleeing')
    // A priest healed it to 5 of 12, above a third: it turns round and fights.
    battle = playEnemyTurn(withHp(battle, 'e1', 5), 'e1')
    expect(modeOf(battle, 'e1')).toBe('attacking')
  })

  it('a sleeping sentry that gets badly hurt wakes straight into fleeing if it is a coward', () => {
    const sleeper = makeEnemy('e1', 7, 5, ['sentry', 'coward'], { hp: 12, maxHp: 12 })
    let battle = makeTestBattle([hero, sleeper])
    battle = playEnemyTurn(battle, 'e1')
    expect(modeOf(battle, 'e1')).toBe('waiting')
    battle = playEnemyTurn(withHp(battle, 'e1', 2), 'e1')
    expect(modeOf(battle, 'e1')).toBe('fleeing')
  })
})
