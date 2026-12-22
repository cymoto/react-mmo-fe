import { describe, expect, it } from 'vitest'
import { AI_TAGS, TAG_DESCRIPTIONS } from '../tags'

describe('AI tags', () => {
  it('describes every tag, and nothing else', () => {
    expect(Object.keys(TAG_DESCRIPTIONS).sort()).toEqual([...AI_TAGS].sort())
  })

  it('has no empty descriptions', () => {
    for (const tag of AI_TAGS) expect(TAG_DESCRIPTIONS[tag].length).toBeGreaterThan(0)
  })
})
