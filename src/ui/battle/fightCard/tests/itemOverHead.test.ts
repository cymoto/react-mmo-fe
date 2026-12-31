/**
 * The item's picture over the head of the one using it on a fight card (itemOverHead.ts):
 * which item shows, and how long it rises and fades.
 */
import { describe, expect, it } from 'vitest'
import { ITEM_OVER_HEAD } from '../../../../config/itemOverHead'
import type { FightScene } from '../../../../battle/scenes/scenes'
import { SCENE_MS } from '../../../../config/battleTimings'
import { itemOverHeadFor, itemOverHeadTiming } from '../itemOverHead'

const scene = (action: string): FightScene => ({ id: 1, actorId: 'a1', action, terrain: 'plains', results: [{ unitId: 'a1', change: 'heal', amount: 5 }] })

describe('itemOverHeadFor', () => {
  it('shows the item an item scene used, over the one acting', () => {
    expect(itemOverHeadFor(scene('uses a potion'))).toBe('potion')
  })

  it('shows nothing for an attack or a spell', () => {
    expect(itemOverHeadFor(scene('attacks'))).toBeNull()
    expect(itemOverHeadFor(scene('casts Fireball'))).toBeNull()
  })
})

describe('itemOverHeadTiming', () => {
  it('rises and fades over about a second (n), stretched by the fight speed setting', () => {
    expect(ITEM_OVER_HEAD.showMs).toBe(1000)
    expect(itemOverHeadTiming(1, false)).toEqual({ delayMs: ITEM_OVER_HEAD.delayMs, durationMs: ITEM_OVER_HEAD.showMs, risePercent: ITEM_OVER_HEAD.risePercent })
    expect(itemOverHeadTiming(2, false)).toMatchObject({ delayMs: ITEM_OVER_HEAD.delayMs * 2, durationMs: ITEM_OVER_HEAD.showMs * 2 })
  })

  it('doesn’t rise when the computer asks for less motion: it only shows and fades where it is', () => {
    expect(itemOverHeadTiming(1, true)).toMatchObject({ durationMs: ITEM_OVER_HEAD.showMs, risePercent: 0 })
  })

  it('is over before the card closes', () => {
    const { delayMs, durationMs } = itemOverHeadTiming(1, false)
    expect(delayMs + durationMs).toBeLessThanOrEqual(SCENE_MS)
  })
})
