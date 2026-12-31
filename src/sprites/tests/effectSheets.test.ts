import { describe, expect, it } from 'vitest'
import layout from '../../../public/art/sprites/layout.json'
import { EFFECT_IDS, EFFECTS, FAE_TALENT_EFFECTS } from '../../config/effects'
import { FAE_TALENTS } from '../../config/faeTalents'

// The effect sheets are drawn by scripts/draw-sprite-sheets.mjs, which lists them in layout.json.
describe('effect sheets in layout.json', () => {
  const drawn = layout.effects.map((effect) => effect.id).sort()

  it('has a drawn sheet for every effect the game plays, and no extra ones', () => {
    expect(drawn).toEqual([...EFFECT_IDS].sort())
  })

  it('gives every sheet a frame size and at least one frame', () => {
    for (const effect of layout.effects) {
      expect(effect.size).toBeGreaterThan(0)
      expect(effect.frames).toBeGreaterThan(0)
    }
  })

  it('names only effects that exist for every launch and burst', () => {
    for (const style of Object.values(EFFECTS)) {
      for (const extra of [style.launch, style.burst]) if (extra) expect(drawn).toContain(extra)
    }
  })

  it('has a drawn sheet for each of Vairess’s Fae talents, named by the talent’s own id', () => {
    for (const talent of Object.keys(FAE_TALENTS) as (keyof typeof FAE_TALENTS)[]) {
      expect(FAE_TALENT_EFFECTS[talent].effect).toBe(talent)
      expect(drawn).toContain(talent)
    }
  })
})
