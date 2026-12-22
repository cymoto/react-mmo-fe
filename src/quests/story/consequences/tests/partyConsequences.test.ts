import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { runSteps } from '../../effects'
import { partyMembers } from '../../party'
import { makeTestContext } from '../../tests/testContext'

const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram' })

describe('stat (lasts the whole quest)', () => {
  it('tells the player who changed, by how much, and that it lasts the quest', () => {
    const ctx = makeTestContext([mira, bram])
    runSteps([{ stat: 'STR', add: 2, to: 'party' }, { stat: 'DEF', add: -1, to: 'best_DEF' }], ctx)
    expect(ctx.lines).toEqual([
      'Mira and Bram feel stronger for the rest of the quest (+2 STR).',
      'Mira feels more fragile for the rest of the quest (-1 TOU).',
    ])
  })

  it('says nothing when nobody is targeted', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ stat: 'STR', add: 2, to: 'nonvoters' }], ctx)
    expect(ctx.lines).toEqual([])
  })
})

describe('buffNextBattle (lasts only the next battle)', () => {
  it('writes the change down for the next fight, not for the quest', () => {
    const ctx = makeTestContext([mira, bram])
    runSteps([{ buffNextBattle: 'STR', add: 1, to: 'best_STR' }, { buffNextBattle: 'STR', add: 2, to: 'best_STR' }], ctx)
    expect(ctx.run.nextFight.buffs).toEqual({ a1: { strength: 3 } })
    expect(ctx.run.statBonus).toEqual({})
  })

  it('tells the player about it, up or down', () => {
    const ctx = makeTestContext([mira, bram])
    runSteps([{ buffNextBattle: 'STR', add: 1, to: 'best_STR' }, { buffNextBattle: 'AGI', add: -2, to: 'party' }], ctx)
    expect(ctx.lines).toEqual([
      'Mira feels stronger for the next fight (+1 STR).',
      'Mira and Bram feel slower for the next fight (-2 AGI).',
    ])
  })

  it('doesn’t count in story stat checks, because it is only for the battle', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ buffNextBattle: 'STR', add: 5 }], ctx)
    expect(partyMembers(ctx)[0].stats.strength).toBe(mira.stats.strength)
  })
})

describe('heal and hurt', () => {
  it('add no line of their own (the party list shows HP)', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ hurt: 5 }, { heal: 2 }], ctx)
    expect(ctx.lines).toEqual([])
  })
})
