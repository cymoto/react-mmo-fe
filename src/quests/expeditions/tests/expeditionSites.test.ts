/**
 * What's inside a site (expeditionSites.ts): rolled from the event's "site" list and the "insides"
 * in expeditions.json, and the hint a wise party reads.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { makeTestEvent } from '../../story/tests/testStory'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { expeditionHaulSoFar, rollSite, roughCountWords, siteHint } from '../expeditionSites'
import { EMPTY_SITE, testExpeditionRun, WRAITHS } from './testExpedition'

describe('rollSite', () => {
  it('is null for an event that isn’t a site', () => {
    expect(rollSite(makeTestEvent(), new SeededDice(1))).toBeNull()
  })

  it('rolls what’s inside by weight, with as many enemies as its counts allow', () => {
    const event = makeTestEvent({ site: [{ inside: 'ghosts', weight: 1 }] })
    const { min, max } = EXPEDITION_KIND.insides.ghosts.enemies[0]
    for (let seed = 1; seed <= 20; seed++) {
      const site = rollSite(event, new SeededDice(seed))!
      expect(site.inside).toBe('ghosts')
      expect(site.foe).toBe(EXPEDITION_KIND.insides.ghosts.foe)
      expect(site.bonusPercent).toBe(EXPEDITION_KIND.insides.ghosts.bonusPercent)
      expect(site.enemies.length).toBeGreaterThanOrEqual(min)
      expect(site.enemies.length).toBeLessThanOrEqual(max)
      expect(site.enemies.every((enemy) => enemy.kind === 'wraith')).toBe(true)
    }
  })

  it('never picks something with weight 0, and keeps an enemy’s own name and percents', () => {
    const event = makeTestEvent({ site: [{ inside: 'empty', weight: 0 }, { inside: 'dragon' }] })
    const site = rollSite(event, new SeededDice(5))!
    expect(site.inside).toBe('dragon')
    expect(site.enemies[0]).toEqual({ kind: 'fire_drake', name: 'Old fire drake', hpPercent: 60, attackPercent: 30 })
  })
})

describe('siteHint', () => {
  it('says nothing below the hint’s Wisdom', () => {
    expect(siteHint(WRAITHS, EXPEDITION_KIND.wisdom.hint - 1)).toBe('')
  })

  it('gives the hint at the hint’s Wisdom, and roughly how many at the count’s', () => {
    expect(siteHint(WRAITHS, EXPEDITION_KIND.wisdom.hint)).toBe(EXPEDITION_KIND.insides.ghosts.hint)
    expect(siteHint(WRAITHS, EXPEDITION_KIND.wisdom.count)).toBe(`${EXPEDITION_KIND.insides.ghosts.hint} By the signs, ${roughCountWords(2)} of them.`)
  })

  it('gives no count for an empty site', () => {
    expect(siteHint(EMPTY_SITE, 10)).toBe(EXPEDITION_KIND.insides.empty.hint)
  })
})

describe('roughCountWords', () => {
  it('picks the first words whose "atMost" covers the count, and the last for more', () => {
    expect(roughCountWords(1)).toBe('just one')
    expect(roughCountWords(2)).toBe('a few')
    expect(roughCountWords(3)).toBe('a few')
    expect(roughCountWords(500)).toBe('a great many')
  })
})

describe('expeditionHaulSoFar', () => {
  it('is the base haul with every percent added, rounded, never below 0', () => {
    expect(expeditionHaulSoFar(testExpeditionRun({ baseHaul: 100, haulPercent: 25 }))).toBe(125)
    expect(expeditionHaulSoFar(testExpeditionRun({ baseHaul: 90, haulPercent: 5 }))).toBe(95)
    expect(expeditionHaulSoFar(testExpeditionRun({ baseHaul: 100, haulPercent: -150 }))).toBe(0)
  })
})
