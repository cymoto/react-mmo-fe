import { describe, expect, it } from 'vitest'
import { maxHp } from '../../../heroes/stats'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { emptyNextFight } from '../context'
import { effectName, runSteps } from '../effects'
import { makeTestContext } from './testContext'

const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram' })
const fullHp = maxHp(mira.stats, mira.level)

describe('narration', () => {
  it('adds plain text and "say" lines with the blanks filled', () => {
    const ctx = makeTestContext([mira, bram])
    runSteps(['{voters} reach {place}.', { say: '{voter} waves.' }], ctx)
    expect(ctx.lines).toEqual(['Mira and Bram reach Ashmoor.', 'Mira waves.'])
  })
})

describe('if with a stat check', () => {
  it('rolls the stat check, so even a strong party can fail', () => {
    const strong = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...mira.stats, strength: 6 } })
    const results = new Set<string>()
    for (let seed = 1; seed <= 100; seed++) {
      const ctx = makeTestContext([strong], seed)
      runSteps([{ if: { stat: 'STR', atLeast: 6 }, then: ['yes'], else: ['no'] }], ctx)
      results.add(ctx.lines[0])
    }
    expect(results).toEqual(new Set(['yes', 'no']))
  })
})

describe('stat effects', () => {
  it('raises a stat for the rest of the quest (Quest\'s STR is Strength)', () => {
    const ctx = makeTestContext([mira, bram])
    runSteps([{ stat: 'STR', add: 5, to: 'voters' }], ctx)
    expect(ctx.run.statBonus).toEqual({ a1: { strength: 5 }, a2: { strength: 5 } })
  })

  it('adds up when used twice, and can lower a stat', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ stat: 'FAI', add: 2 }, { stat: 'FAI', add: -3 }], ctx)
    expect(ctx.run.statBonus).toEqual({ a1: { faith: -1 } })
  })
})

describe('heal and hurt', () => {
  it('hurts but never below 1 HP', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ hurt: 1000, to: 'party' }], ctx)
    expect(ctx.run.hp.a1).toBe(1)
  })

  it('heals but never above max HP', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ hurt: 10 }, { heal: 4 }], ctx)
    expect(ctx.run.hp.a1).toBe(fullHp - 6)
    runSteps([{ heal: 1000 }], ctx)
    expect(ctx.run.hp.a1).toBe(fullHp)
  })

  it('leaves a fallen member (0 HP) alone, so a story heal can\'t bring them back', () => {
    const ctx = makeTestContext([mira])
    ctx.run.hp.a1 = 0
    runSteps([{ heal: 10 }, { hurt: 1 }], ctx)
    expect(ctx.run.hp.a1).toBe(0)
  })
})

describe('next fight effects', () => {
  it('writes down how the next fight starts, extra or fewer enemies, the boss and ready moves', () => {
    const ctx = makeTestContext([mira])
    runSteps(
      [
        { fight: 'ambush' },
        { spawn: 'bone_hound', count: 2 },
        { remove: 'skeleton' },
        { boss: -10 },
        { boss: 5 },
        { ready: 'ult', to: 'party' },
      ],
      ctx,
    )
    expect(ctx.run.nextFight).toEqual({
      ...emptyNextFight(),
      start: ['ambush'],
      enemies: { bone_hound: 2, skeleton: -1 },
      bossPercent: -5,
      ready: [{ move: 'ult', adventurer: 'a1' }],
    })
  })
})

describe('addTag and if', () => {
  it('gives the quest a tag once', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ addTag: 'wolf_friends' }, { addTag: 'wolf_friends' }], ctx)
    expect(ctx.run.tags).toEqual(['wolf_friends'])
  })

  it('runs "then" when the condition holds and "else" when it doesn\'t', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ if: { party: 1 }, then: ['yes'], else: ['no'] }, { if: { party: 3 }, then: ['yes'], else: ['no'] }], ctx)
    expect(ctx.lines).toEqual(['yes', 'no'])
  })

  it('runs nothing for a missing else', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ if: { party: 3 }, then: ['yes'] }], ctx)
    expect(ctx.lines).toEqual([])
  })
})

describe('effectName', () => {
  it('finds which effect a step is, ignoring helper fields like "to" and "count"', () => {
    expect(effectName({ to: 'party', heal: 5 })).toBe('heal')
    expect(effectName({ if: { party: 1 }, then: [] })).toBe('if')
    expect(effectName({ dance: true })).toBeUndefined()
    expect(effectName('just narration')).toBe('say')
  })
})
