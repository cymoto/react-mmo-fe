import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { findUnit, type Battle } from '../../../battleState'
import type { BattleMap } from '../../../grid'
import type { BattleUnit } from '../../../units'
import { startingBrain, type AiMode } from '../../brain'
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
  // Shared enemies for the cases below. Each case builds a small battle and
  // says which mode the unit with id 'e1' should pick on its next turn.
  const guard = makeEnemy('e1', 5, 0, ['guardian'])
  const wizard = makeEnemy('e2', 6, 0, ['vulnerable'])
  const gapGuard = makeEnemy('e1', 5, 3, ['guardian'])
  const gapArcher = makeEnemy('e2', 6, 2, ['vulnerable'], { attackRange: 3 })
  const archer = makeEnemy('e1', 5, 0, ['brute'], { attackRange: 3 })
  const skirmisher = makeEnemy('e1', 5, 0, ['skirmisher'], { attackRange: 3 })
  const worm = makeEnemy('e1', 7, 5, ['sentry'])
  const coward = makeEnemy('e1', 5, 0, ['coward'], { hp: 9, maxHp: 12 })
  const cowardGuard = { hp: 2, maxHp: 12, ai: startingBrain(['guardian', 'coward']) }

  /** One row: what the case is about, the units in the battle, the map (open if left out) and the mode e1 picks. */
  type Case = { name: string; units: BattleUnit[]; map?: BattleMap; mode: AiMode }
  const cases: Case[] = [
    { name: 'a plain enemy attacks', units: [hero, makeEnemy('e1', 5, 0, ['brute'])], mode: 'attacking' },
    // Cowards: they flee once down to a third of their HP.
    { name: 'a healthy coward attacks', units: [hero, coward], mode: 'attacking' },
    { name: 'a coward flees once down to a third of its HP', units: [hero, { ...coward, hp: 4 }], mode: 'fleeing' },
    // Guardians.
    { name: 'a guardian guards while a vulnerable ally is alive', units: [hero, guard, wizard], mode: 'guarding' },
    { name: 'a guardian attacks once its vulnerable ally has fallen', units: [hero, guard, { ...wizard, hp: 0 }], mode: 'attacking' },
    { name: 'a guardian does not count itself as the one to protect', units: [hero, makeEnemy('e1', 5, 0, ['guardian', 'vulnerable'])], mode: 'attacking' },
    { name: 'a guardian guards a ranged ally without the vulnerable tag', units: [hero, guard, makeEnemy('e2', 6, 0, ['skirmisher'], { attackRange: 3 })], mode: 'guarding' },
    { name: 'a guardian does not guard a melee ally', units: [hero, guard, makeEnemy('e2', 6, 0, ['brute'])], mode: 'attacking' },
    { name: 'a guardian holds the gap between the adventurers and its ally', units: [makePlayer('a1', 0, 2), gapGuard, gapArcher], map: gapMap, mode: 'holding' },
    { name: 'a guardian guards the usual way on an open map with no gap', units: [makePlayer('a1', 0, 2), gapGuard, gapArcher], mode: 'guarding' },
    { name: 'a badly hurt cowardly guardian flees instead of holding (higher priority)', units: [makePlayer('a1', 0, 2), { ...gapGuard, ...cowardGuard }, gapArcher], map: gapMap, mode: 'fleeing' },
    { name: 'a badly hurt cowardly guardian flees instead of guarding', units: [hero, { ...guard, ...cowardGuard }, wizard], mode: 'fleeing' },
    // Ranged enemies.
    { name: 'a ranged enemy shoots', units: [hero, archer], mode: 'shooting' },
    { name: 'a melee enemy with the same tags attacks', units: [hero, { ...archer, attackRange: 1 }], mode: 'attacking' },
    { name: 'a skirmisher shoots while nobody is close', units: [hero, skirmisher], mode: 'shooting' },
    { name: 'a skirmisher kites once an adventurer is next to it', units: [makePlayer('a1', 4, 0), skirmisher], mode: 'kiting' },
    { name: 'a ranged enemy never kites without the skirmisher tag', units: [makePlayer('a1', 4, 0), archer], mode: 'shooting' },
    { name: 'a melee skirmisher just attacks', units: [makePlayer('a1', 4, 0), makeEnemy('e1', 5, 0, ['skirmisher'])], mode: 'attacking' },
    // Sentries: they wait until someone comes within 3 steps or hurts them.
    { name: 'a sentry keeps waiting while nobody is near', units: [hero, worm], mode: 'waiting' },
    { name: 'a sentry wakes up when an adventurer comes within 3 steps', units: [makePlayer('a1', 5, 4), worm], mode: 'attacking' },
    { name: 'a sentry wakes up when it gets hurt', units: [hero, { ...worm, hp: worm.maxHp - 1 }], mode: 'attacking' },
    { name: 'a sentry stays awake once woken, even if everyone walks away', units: [hero, { ...worm, ai: { ...worm.ai!, mode: 'attacking' } }], mode: 'attacking' },
    { name: 'a ranged sentry wakes up into shooting', units: [makePlayer('a1', 5, 4), makeEnemy('e1', 7, 5, ['sentry'], { attackRange: 3 })], mode: 'shooting' },
  ]

  it.each(cases)('$name', ({ units, map, mode }) => {
    const battle = makeTestBattle(units, map ? { map } : {})
    expect(nextMode(battle, findUnit(battle, 'e1')!)).toBe(mode)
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
