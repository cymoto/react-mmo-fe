/**
 * What the expedition screens read from the rules (expeditionView.ts): the trip under way, and
 * the result notice telling a failed trip from one that came home (and from a plain quest).
 */
import { describe, expect, it } from 'vitest'
import type { ActiveQuest, QuestResult } from '../../../quests/questRun'
import { testExpeditionRun, WRAITHS } from '../../../quests/expeditions/tests/testExpedition'
import { expeditionHomecomingOf, expeditionOf, isFailedExpedition } from '../expeditionView'

/** A quest result with nothing in it, as the rules write one (comingHome.ts, expeditionHome.ts). */
const result = (changes: Partial<QuestResult> = {}): QuestResult => {
  return { name: 'Healing herbs', cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null, fallenHero: null, ...changes }
}

/** Just enough of a quest under way for expeditionOf. */
const questWith = (expedition: ActiveQuest['expedition']): ActiveQuest => ({ expedition }) as ActiveQuest

describe('a trip under way', () => {
  it('shows its resource, risk and the haul so far, with every percent added', () => {
    expect(expeditionOf(questWith(testExpeditionRun({ haulPercent: 25 })))).toEqual({ resource: 'arrows', risk: 'low', haul: 125, foe: null })
  })

  it('names the foe while a fight is on', () => {
    const fight = { foe: WRAITHS.foe, enemies: WRAITHS.enemies, start: [], bonusPercent: 25 }
    expect(expeditionOf(questWith(testExpeditionRun({ fight })))?.foe).toBe('the wraiths')
  })

  it('is nothing on a plain quest', () => {
    expect(expeditionOf(questWith(undefined))).toBeUndefined()
  })
})

describe('the result notice', () => {
  it('a trip that came home shows its haul', () => {
    const home = result({ cameHome: true, experience: 120, expeditionHaul: { resource: 'medicine', amount: 90 } })
    expect(expeditionHomecomingOf(home)).toEqual({ resource: 'medicine', amount: 90 })
    expect(isFailedExpedition(home)).toBe(false)
  })

  it('a failed trip (its haul written as null) reads as a failed expedition with no haul', () => {
    const failed = result({ expeditionHaul: null })
    expect(isFailedExpedition(failed)).toBe(true)
    expect(expeditionHomecomingOf(failed)).toBeNull()
  })

  it('a plain quest is neither', () => {
    expect(isFailedExpedition(result())).toBe(false)
    expect(expeditionHomecomingOf(result({ cameHome: true }))).toBeNull()
  })
})
