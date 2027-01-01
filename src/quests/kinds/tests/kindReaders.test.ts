/**
 * The readers for the quest kind files: each mistake in a file is one plain line naming
 * the file, the place in it and what's wrong, like
 *   bossQuests.json, quest 2 ("the buried crown of {place}"): "stops" needs a whole number of 1 or more, not "four".
 */
import { describe, expect, it } from 'vitest'
import bossFile from '../data/bossQuests.json'
import aidFile from '../data/aidQuests.json'
import { bossQuestStoryProblems, readBossQuests } from '../bossQuestKind'
import { readAidQuests } from '../aidQuestKind'
import { readCampQuests } from '../campQuestKind'

/** The real boss quest file with some fields changed. */
const bossWith = (change: Record<string, unknown>) => readBossQuests({ ...bossFile, ...change })
/** The real aid quest file with some fields changed. */
const aidWith = (change: Record<string, unknown>) => readAidQuests({ ...aidFile, ...change })

describe('readBossQuests', () => {
  it('fills in a quest’s weight of 1 and keeps what it sets', () => {
    const quest = { name: 'the drowned crown of {place}', villain: 'the Grave Admiral', place: 'Saltmere', stops: 4, reward: { copper: 6000 }, challengeRating: 2, weight: 2 }
    const { kind, problems } = bossWith({ quests: [{ name: 'the stolen bell of {place}' }, quest] })
    expect(problems).toEqual([])
    expect(kind.quests).toEqual([{ name: 'the stolen bell of {place}', weight: 1 }, quest])
  })

  it.each([
    ['a missing number', { boardSize: undefined }, 'bossQuests.json: "boardSize" is missing (it needs a whole number of 1 or more).'],
    ['a number written as words', { boardSize: 'three' }, 'bossQuests.json: "boardSize" needs a whole number of 1 or more, not "three".'],
    ['fewest stops above most stops', { stops: { min: 5, max: 3 } }, 'bossQuests.json, stops: "max" needs to be at least "min" (5).'],
    ['a field it doesn’t know (a typo)', { boardSise: 3 }, 'bossQuests.json: unknown field "boardSise" (did you mean "boardSize"?); allowed: boardSize, stops, rewardPerStop, challengeRating, quests.'],
    ['no quests at all', { quests: [] }, 'bossQuests.json: "quests" needs at least one quest.'],
    ['a quest with no name', { quests: [{ name: '' }] }, 'bossQuests.json, quest 1: "name" is empty.'],
    ['a quest whose stops are words', { quests: [{ name: 'the bell', stops: 'four' }] }, 'bossQuests.json, quest 1 ("the bell"): "stops" needs a whole number of 1 or more, not "four".'],
    ['a quest with a typo in a field', { quests: [{ name: 'the bell', villian: 'Naeruhn' }] }, 'bossQuests.json, quest 1 ("the bell"): unknown field "villian" (did you mean "villain"?); allowed: name, weight, villain, place, stops, reward, challengeRating.'],
    ['a quest with a reward that isn’t a number', { quests: [{ name: 'the bell', reward: { copper: '5' } }] }, 'bossQuests.json, quest 1 ("the bell"), reward: "copper" needs a whole number of 0 or more, not "5".'],
    ['a blank the board can’t fill', { quests: [{ name: 'the bell of {town}' }] }, 'bossQuests.json, quest 1 ("the bell of {town}"): unknown blank {town} in "name"; allowed: {place}.'],
    ['every quest turned off', { quests: [{ name: 'the bell', weight: 0 }] }, 'bossQuests.json: every quest has weight 0, so the board has nothing to offer.'],
  ])('reports %s', (_what, change, problem) => {
    expect(bossWith(change).problems).toEqual([problem])
  })

  it('reports a quest that names a villain who isn’t in events.json', () => {
    const { kind } = bossWith({ quests: [{ name: 'the bell', villain: 'Naeruh' }] })
    expect(bossQuestStoryProblems(kind, ['Naeruhn'])).toEqual(['bossQuests.json, quest 1 ("the bell"): the villain "Naeruh" isn’t one of the villains in src/quests/story/data/events.json.'])
  })
})

describe('readCampQuests', () => {
  it('reports a bonus that is no number and a name with a blank it can’t fill', () => {
    expect(readCampQuests({ name: 'the camp near {place}', rewardBonus: 'lots' }).problems).toEqual([
      'campQuests.json: unknown blank {place} in "name"; allowed: {village}.',
      'campQuests.json: "rewardBonus" needs a number of 0 or more, not "lots".',
    ])
  })
})

describe('readAidQuests', () => {
  it.each([
    ['a missing route', { routes: { ground: aidFile.routes.ground, naval: aidFile.routes.naval } }, 'aidQuests.json, routes: the route "both" is missing.'],
    ['a route the game doesn’t know', { routes: { ...aidFile.routes, river: { label: 'River', stops: ['event'] } } }, 'aidQuests.json, routes: unknown route "river" (the routes are "ground", "naval" and "both").'],
    ['a stop kind the game doesn’t know', { routes: { ...aidFile.routes, ground: { label: 'Ground', stops: ['event', 'picnic'] } } }, 'aidQuests.json, routes, ground: unknown stop "picnic" (stops are "event", "convoy" and "sea").'],
    ['a plan that doesn’t start with an event', { routes: { ...aidFile.routes, ground: { label: 'Ground', stops: ['convoy', 'event'] } } }, 'aidQuests.json, routes, ground: the first stop must be "event".'],
    ['more cargo at the least than at the most', { cargo: { ...aidFile.cargo, min: 600 } }, 'aidQuests.json, cargo: "max" needs to be at least "min" (600).'],
    ['a step of 0, which would divide by 0', { cargo: { ...aidFile.cargo, step: 0 } }, 'aidQuests.json, cargo: "step" needs a whole number of 1 or more, not 0.'],
    ['a blank the name can’t use, with a guess at the one meant', { name: '{kingdon} needs aid' }, 'aidQuests.json: unknown blank {kingdon} in "name" (did you mean "{kingdom}"?); allowed: {kingdom}.'],
  ])('reports %s', (_what, change, problem) => {
    expect(aidWith(change).problems).toEqual([problem])
  })
})
