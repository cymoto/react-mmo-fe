import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { copperLine } from '../rewardConsequences'
import { runSteps } from '../../effects'
import { makeTestContext } from '../../tests/testContext'

const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })

describe('gainSupplies and loseSupplies', () => {
  it('add to the quest’s supplies and tell the player', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ gainSupplies: 'arrows', amount: 5 }, { gainSupplies: 'crystals', amount: 1 }], ctx)
    expect(ctx.run.supplies).toMatchObject({ arrows: 5, crystals: 1 })
    expect(ctx.lines).toEqual(['The party gains 5 arrows.', 'The party gains 1 magic crystals.'])
  })

  it('lose only what the party has, and say what was really lost', () => {
    const ctx = makeTestContext([mira])
    ctx.run.supplies.gunpowder = 3
    runSteps([{ loseSupplies: 'gunpowder', amount: 5 }, { loseSupplies: 'gunpowder', amount: 2 }], ctx)
    expect(ctx.run.supplies.gunpowder).toBe(0)
    // The second loss found nothing left, so it says nothing.
    expect(ctx.lines).toEqual(['The party loses 3 gunpowder.'])
  })
})

describe('copper', () => {
  it('changes the quest’s reward, never below 0, and tells the player', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ copper: 200 }, { copper: -5000 }], ctx)
    expect(ctx.run.reward.copper).toBe(0)
    expect(ctx.lines).toEqual(['The quest’s reward goes up by 200 copper.', 'The quest’s reward goes down by 1200 copper.'])
  })
})

describe('copperLine', () => {
  it('says how much the reward went up or down', () => {
    expect(copperLine(300)).toBe('The quest’s reward goes up by 300 copper.')
    expect(copperLine(0)).toBe('The quest’s reward goes up by 0 copper.')
    expect(copperLine(-50)).toBe('The quest’s reward goes down by 50 copper.')
  })
})
