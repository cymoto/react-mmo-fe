/**
 * Reading the quest files (questFiles.ts): each JSON file in data/ is checked against
 * data/quest.schema.json, gets its file's name as its id, and a file of the wrong shape is left
 * out with a message naming the file and the place in it.
 */
import { describe, expect, it } from 'vitest'
import QUEST_SCHEMA from '../data/quest.schema.json'
import { STAT_NAMES } from '../../../heroes/stats'
import { questIdFromPath, readQuestFiles } from '../questFiles'
import type { UniqueQuestData } from '../questTypes'

/**
 * A quest file using every field the quest types have, once each. TypeScript checks it against
 * the types (UniqueQuestData); the tests below check it against the schema, so the two can't drift apart.
 */
const EVERY_FIELD: UniqueQuestData & { $schema: string } = {
  $schema: './quest.schema.json',
  note: 'For writers.',
  heroId: 'noelani',
  step: 1,
  name: 'the test trail',
  blurb: 'A test.',
  place: 'Testford',
  reward: { copper: 100, experience: 10 },
  challengeRating: 1,
  seed: 42,
  cast: { noelani: { uniqueHero: 'noelani' }, bob: { name: 'Bob', portrait: null } },
  start: 'hello',
  scenes: {
    hello: {
      kind: 'dialogue',
      note: 'The start.',
      lines: [{ speaker: 'noelani', side: 'left', text: 'Hi, {you}.' }],
      choices: [
        { label: 'Climb', next: 'climb', effects: { hp: -3, rewardCopper: 50 }, result: ['Ouch.'] },
        { label: 'Sneak', next: 'fight', check: { stat: 'agility', need: 5, fail: { next: 'climb', effects: { hp: -1 }, result: ['Spotted.'] } } },
      ],
    },
    climb: { kind: 'event', note: 'A cliff.', title: 'A cliff', text: ['It is tall.'], image: 'rockslide', next: 'fight' },
    fight: {
      kind: 'battle',
      note: 'The fight.',
      foe: 'Bob’s gang',
      enemies: [{ kind: 'bandit', name: 'Bob', hpPercent: 100, attackPercent: 20 }],
      challengeRating: 2,
      ambush: true,
      next: 'bye',
    },
    bye: { kind: 'dialogue', lines: [{ speaker: 'bob', text: 'You win.' }], next: null },
  },
}

/** Every field name the schema knows, anywhere in it (its own keywords left out). */
const schemaFieldNames = (part: unknown, names = new Set<string>()): Set<string> => {
  if (typeof part !== 'object' || part === null) return names
  for (const [key, value] of Object.entries(part)) {
    if (key === 'properties') for (const field of Object.keys(value as object)) names.add(field)
    schemaFieldNames(value, names)
  }
  return names
}

/** Every key used anywhere in a piece of data, except the ids of scenes and cast members (they're the writer's own words). */
const dataKeys = (part: unknown, names = new Set<string>(), isIdMap = false): Set<string> => {
  if (typeof part !== 'object' || part === null) return names
  for (const [key, value] of Object.entries(part)) {
    if (!isIdMap && !Array.isArray(part)) names.add(key)
    dataKeys(value, names, key === 'scenes' || key === 'cast')
  }
  return names
}

describe('questIdFromPath', () => {
  it('is the file’s name without its folder or .json', () => {
    expect(questIdFromPath('./data/noelani-1.json')).toBe('noelani-1')
  })
})

describe('readQuestFiles', () => {
  it('reads a good file into a quest with its file’s name as its id (without "$schema")', () => {
    const read = readQuestFiles({ './data/noelani-7.json': EVERY_FIELD })
    expect(read.problems).toEqual([])
    const { $schema, ...data } = EVERY_FIELD
    expect($schema).toBe('./quest.schema.json')
    expect(read.quests).toEqual({ 'noelani-7': { ...data, id: 'noelani-7' } })
  })

  it('leaves out a file of the wrong shape, naming the file and the place in it', () => {
    const broken = { ...EVERY_FIELD, reward: { copper: '100', experience: 10 }, scenes: { ...EVERY_FIELD.scenes, bye: { kind: 'dialogue', lines: [{ speker: 'bob', text: 'Hi.' }] } } }
    const read = readQuestFiles({ './data/noelani-7.json': broken, './data/noelani-8.json': { ...EVERY_FIELD, step: 2 } })
    expect(Object.keys(read.quests)).toEqual(['noelani-8'])
    expect(read.problems).toEqual([
      'Quest file "noelani-7.json", at reward.copper: it should be a number, but it’s "100" (text).',
      'Quest file "noelani-7.json", at scenes.bye.lines[0]: "speker" isn’t a field here (did you mean "speaker"?). It can have: speaker, side, text.',
    ])
  })

  it('names a scene kind that isn’t one', () => {
    const broken = { ...EVERY_FIELD, scenes: { ...EVERY_FIELD.scenes, bye: { kind: 'dialog', lines: [] } } }
    expect(readQuestFiles({ './data/noelani-7.json': broken }).problems).toEqual([
      'Quest file "noelani-7.json", at scenes.bye.kind: it’s "dialog", but it should be one of "dialogue", "event", "battle".',
    ])
  })
})

describe('the quest schema (data/quest.schema.json)', () => {
  it('knows every field the quest types have, and no others', () => {
    // EVERY_FIELD uses every field of the types, so the schema's field names should be exactly its keys.
    expect([...schemaFieldNames(QUEST_SCHEMA)].sort()).toEqual([...dataKeys(EVERY_FIELD)].sort())
  })

  it('lets a check use every stat, and only those', () => {
    expect(QUEST_SCHEMA.definitions.check.properties.stat.enum).toEqual([...STAT_NAMES])
  })
})
