import { describe, expect, it } from 'vitest'
import { AI_TAGS, TAG_DESCRIPTIONS } from '../tags'
import { SENTRY_WAKE_STEPS } from '../../../config/ai'

describe('AI tags', () => {
  it('describes every tag, and nothing else, with no empty descriptions', () => {
    expect(Object.keys(TAG_DESCRIPTIONS).sort()).toEqual([...AI_TAGS].sort())
    for (const tag of AI_TAGS) expect(TAG_DESCRIPTIONS[tag].length, tag).toBeGreaterThan(0)
  })

  it('says how close a sentry lets an adventurer come, from the config', () => {
    expect(TAG_DESCRIPTIONS.sentry).toContain(`within ${SENTRY_WAKE_STEPS} steps`)
  })
})
