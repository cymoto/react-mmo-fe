/**
 * Helpers for the expedition tests only: an expedition run with a site, ready for story effects.
 */
import type { StoryContext } from '../../story/context'
import type { ExpeditionRun, SiteRoll } from '../expeditionTypes'

/** Two wraiths inside, worth 25% more haul. */
export const WRAITHS: SiteRoll = { inside: 'ghosts', foe: 'the wraiths', enemies: [{ kind: 'wraith' }, { kind: 'wraith' }], bonusPercent: 25 }

/** Nobody inside, worth 10% more haul for going in. */
export const EMPTY_SITE: SiteRoll = { inside: 'empty', foe: 'nobody', enemies: [], bonusPercent: 10 }

/** An arrows trip at its first stop, 100 arrows before bonuses, with the wraiths (or the site given) inside. */
export const testExpeditionRun = (overrides: Partial<ExpeditionRun> = {}): ExpeditionRun => {
  return { resource: 'arrows', risk: 'low', baseHaul: 100, haulPercent: 0, site: WRAITHS, scouted: false, fight: null, again: false, siteChoices: [], ...overrides }
}

/** The context with an expedition run on it. */
export const onExpedition = (ctx: StoryContext, overrides: Partial<ExpeditionRun> = {}): StoryContext => {
  return { ...ctx, run: { ...ctx.run, expedition: testExpeditionRun(overrides) } }
}
