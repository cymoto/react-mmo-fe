/**
 * The expeditions file reader (expeditionKind.ts): it reads every field of expeditions.json,
 * fills in what a writer may leave out, and names each mistake with the field to fix.
 */
import { describe, expect, it } from 'vitest'
import realFile from '../data/expeditions.json'
import { readExpeditions } from '../expeditionKind'

/** The real file with some fields swapped, to try one mistake at a time. */
const withFields = (fields: Record<string, unknown>): unknown => {
  return { ...realFile, ...fields }
}

/** The real file with one "insides" entry swapped. */
const withInside = (name: string, inside: unknown): unknown => {
  return withFields({ insides: { ...realFile.insides, [name]: inside } })
}

describe('readExpeditions', () => {
  it('reads the real file with no mistakes', () => {
    expect(readExpeditions(realFile).problems).toEqual([])
  })

  it('reads the stops, the experience, the boosts and the Wisdom thresholds', () => {
    const { kind } = readExpeditions(realFile)
    expect(kind.stops).toEqual({ min: 3, max: 5 })
    expect(kind.experiencePerStop).toBe(40)
    expect(kind.forResourceBoost).toBe(3)
    expect(kind.fightBonusPercent).toBe(25)
    expect(kind.wisdom).toEqual({ hint: 5, count: 8 })
  })

  it('reads the three risks with their haul times and challenge ratings', () => {
    const { kind } = readExpeditions(realFile)
    expect(kind.risks.low).toMatchObject({ haulTimes: 1, challengeRating: 1 })
    expect(kind.risks.medium).toMatchObject({ haulTimes: 1.5, challengeRating: 2 })
    expect(kind.risks.high).toMatchObject({ haulTimes: 2, challengeRating: 3 })
  })

  it('has every one of the seven resources', () => {
    const { kind } = readExpeditions(realFile)
    expect(Object.keys(kind.resources).sort()).toEqual(['arrows', 'copper', 'crystals', 'food', 'gunpowder', 'medicine', 'reverence'])
  })

  it('reads each resource’s scouting line, the one line its scouting party’s letter gives (n)', () => {
    const { kind } = readExpeditions(realFile)
    for (const resource of Object.values(kind.resources)) expect(resource.scoutingLine.length).toBeGreaterThan(0)
  })

  it('names a resource with no scouting line', () => {
    const { title, haulPerStop } = realFile.resources.copper
    const { problems } = readExpeditions(withFields({ resources: { ...realFile.resources, copper: { title, haulPerStop } } }))
    expect(problems.some((problem) => problem.includes('resources, copper') && problem.includes('scoutingLine'))).toBe(true)
  })

  it('turns an enemy count into a least and a most (a lone number is both, none is 1)', () => {
    const { kind } = readExpeditions(
      withInside('test', { foe: 'the test', hint: 'A hint.', bonusPercent: 10, enemies: [{ kind: 'wraith' }, { kind: 'bandit', count: 2 }, { kind: 'bandit_archer', count: [0, 2] }] }),
    )
    expect(kind.insides.test.enemies.map((enemy) => [enemy.kind, enemy.min, enemy.max])).toEqual([
      ['wraith', 1, 1],
      ['bandit', 2, 2],
      ['bandit_archer', 0, 2],
    ])
  })

  it('names an unknown enemy kind, a count backwards and an unknown field', () => {
    const { problems } = readExpeditions(withInside('test', { foe: 'x', hint: 'y', bonusPercent: 10, enemies: [{ kind: 'dragon' }, { kind: 'bandit', count: [3, 1] }], weight: 2 }))
    expect(problems).toEqual([
      'expeditions.json, insides, test: unknown field "weight".',
      'expeditions.json, insides, test, enemy 1: unknown enemy kind "dragon" (see src/config/enemies.ts).',
      'expeditions.json, insides, test, enemy 2: "count" needs a whole number, or a least and a most like [1, 3] (the least first).',
    ])
  })

  it('names a missing resource or risk', () => {
    const { copper: _copper, ...resources } = realFile.resources
    const { high: _high, ...risks } = realFile.risks
    const { problems } = readExpeditions(withFields({ resources, risks }))
    expect(problems).toContain('expeditions.json, resources: "copper" is missing.')
    expect(problems).toContain('expeditions.json, risks: "high" is missing.')
  })

  it('names fewest stops above most stops', () => {
    expect(readExpeditions(withFields({ stops: { min: 5, max: 3 } })).problems).toEqual(['expeditions.json, stops: "max" needs to be at least "min" (5).'])
  })

  it('needs the rough counts in order, from fewest up', () => {
    const roughCounts = [
      { atMost: 3, words: 'a few' },
      { atMost: 1, words: 'one' },
    ]
    expect(readExpeditions(withFields({ roughCounts })).problems).toEqual(['expeditions.json, roughCounts: each "atMost" needs to be bigger than the one before it.'])
  })
})
