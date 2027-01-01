/**
 * The expedition effects and conditions (see consequences/expeditionConsequences.ts and conditions.ts):
 * battle, haul, scout and sneak, and the scouted and siteIs checks. On any other quest they do nothing.
 */
import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { EMPTY_SITE, onExpedition, WRAITHS } from '../../expeditions/tests/testExpedition'
import { checkCondition } from '../conditions'
import { effectProblems, runSteps } from '../effects'
import { makeTestContext } from './testContext'

const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })

/** A context on an expedition (with the wraiths inside, unless the overrides say otherwise). */
const expeditionContext = (overrides = {}) => onExpedition(makeTestContext([mira]), overrides)

describe('haul', () => {
  it('raises or lowers the haul by a percent, and says so', () => {
    const ctx = expeditionContext()
    runSteps([{ haul: 20 }, { haul: -5 }], ctx)
    expect(ctx.run.expedition!.haulPercent).toBe(15)
    expect(ctx.lines).toEqual(['The haul grows by 20%.', 'The haul shrinks by 5%.'])
  })

  it('does nothing on a quest that isn’t an expedition', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ haul: 20 }], ctx)
    expect(ctx.lines).toEqual([])
    expect(ctx.run.expedition).toBeUndefined()
  })
})

describe('battle', () => {
  it('starts a fight with what’s inside the site, and the site is dealt with', () => {
    const ctx = expeditionContext()
    runSteps([{ battle: 'site' }], ctx)
    expect(ctx.run.expedition!.fight).toEqual({ foe: 'the wraiths', enemies: WRAITHS.enemies, start: [], bonusPercent: 25 })
    expect(ctx.run.expedition!.site).toBeNull()
    expect(ctx.lines).toEqual(['A fight with the wraiths is coming: Wraith ×2.'])
  })

  it('can start with an ambush, or with the party ready (the enemies lose their first turn)', () => {
    const ambushed = expeditionContext()
    runSteps([{ battle: 'site', ambush: true }], ambushed)
    expect(ambushed.run.expedition!.fight!.start).toEqual(['ambush'])
    expect(ambushed.lines).toEqual(['A fight with the wraiths is coming: Wraith ×2. They get the first move.'])
    const ready = expeditionContext()
    runSteps([{ battle: 'site', ready: true }], ready)
    expect(ready.run.expedition!.fight!.start).toEqual(['headstart'])
    expect(ready.lines).toEqual(['A fight with the wraiths is coming: Wraith ×2. You go in ready: they lose their first turn.'])
  })

  it('at an empty site there’s nobody to fight: the haul gets the site’s bonus right away', () => {
    const ctx = expeditionContext({ site: EMPTY_SITE })
    runSteps([{ battle: 'site' }], ctx)
    expect(ctx.run.expedition!.fight).toBeNull()
    expect(ctx.run.expedition!.haulPercent).toBe(10)
    expect(ctx.lines).toEqual(['There’s nobody inside. You take what’s lying around (+10% haul).'])
  })

  it('a set fight lists its own enemies, foe and bonus (the bonus is the file’s when left out)', () => {
    const ctx = expeditionContext()
    runSteps([{ battle: [{ kind: 'bandit', count: 2 }, { kind: 'bandit_brute', name: 'Big Tom', hpPercent: 20 }], foe: 'the toll gang' }], ctx)
    expect(ctx.run.expedition!.fight).toEqual({
      foe: 'the toll gang',
      enemies: [{ kind: 'bandit' }, { kind: 'bandit' }, { kind: 'bandit_brute', name: 'Big Tom', hpPercent: 20 }],
      start: [],
      bonusPercent: EXPEDITION_KIND.fightBonusPercent,
    })
    // A set fight leaves the site alone.
    expect(ctx.run.expedition!.site).toEqual(WRAITHS)
  })

  it('is checked: "site" or a list of known enemies, and only its own fields', () => {
    expect(effectProblems({ battle: 'site', ambush: true })).toEqual([])
    expect(effectProblems({ battle: [{ kind: 'dragon' }] })).toEqual(['effect "battle" has an unknown enemy "dragon"; allowed: any enemy kind in src/config/enemies.ts'])
    expect(effectProblems({ battle: 'cave' })).toEqual(['effect "battle" needs "site" or a list of enemies like [{ "kind": "bandit", "count": 2 }]'])
    expect(effectProblems({ battle: [{ kind: 'bandit', count: 0 }] })).toEqual(['effect "battle" needs a count of 1 or more'])
  })
})

describe('scout', () => {
  it('shows exactly what’s inside, marks the site scouted, and has "Continue" show the site again', () => {
    const ctx = expeditionContext()
    runSteps([{ scout: true }], ctx)
    expect(ctx.run.expedition).toMatchObject({ scouted: true, again: true })
    expect(ctx.lines).toEqual(['You scout ahead and see exactly what’s inside: Wraith ×2.'])
  })

  it('says so when nobody is inside', () => {
    const ctx = expeditionContext({ site: EMPTY_SITE })
    runSteps([{ scout: true }], ctx)
    expect(ctx.lines).toEqual(['You scout ahead: there’s nobody inside.'])
  })
})

describe('sneak', () => {
  it('slips past with half the site’s bonus and no fight', () => {
    const ctx = expeditionContext({ scouted: true })
    runSteps([{ sneak: true }], ctx)
    expect(ctx.run.expedition).toMatchObject({ haulPercent: 12, fight: null, site: null })
    expect(ctx.lines).toEqual(['You slip past the wraiths and help yourselves (+12% haul).'])
  })
})

describe('the expedition conditions', () => {
  it('scouted holds once the site was scouted', () => {
    expect(checkCondition({ scouted: true }, expeditionContext())).toBe(false)
    expect(checkCondition({ scouted: true }, expeditionContext({ scouted: true }))).toBe(true)
    expect(checkCondition({ scouted: false }, expeditionContext())).toBe(true)
  })

  it('siteIs holds for what’s inside', () => {
    expect(checkCondition({ siteIs: 'ghosts' }, expeditionContext())).toBe(true)
    expect(checkCondition({ siteIs: 'dragon' }, expeditionContext())).toBe(false)
  })

  it('both are false on a quest that isn’t an expedition', () => {
    expect(checkCondition({ scouted: true }, makeTestContext([mira]))).toBe(false)
    expect(checkCondition({ siteIs: 'ghosts' }, makeTestContext([mira]))).toBe(false)
  })
})
