/**
 * The JSON Schemas in data/schemas/ make editors autocomplete the quest kind files and explain
 * each field. This test keeps them in step with the files: each file points to its schema, and
 * every field the file has is one the schema describes.
 */
import { describe, expect, it } from 'vitest'
import bossFile from '../data/bossQuests.json'
import campFile from '../data/campQuests.json'
import aidFile from '../data/aidQuests.json'
import bossSchema from '../data/schemas/bossQuests.schema.json'
import campSchema from '../data/schemas/campQuests.schema.json'
import aidSchema from '../data/schemas/aidQuests.schema.json'

const FILES = [
  ['bossQuests', bossFile, bossSchema],
  ['campQuests', campFile, campSchema],
  ['aidQuests', aidFile, aidSchema],
] as const

describe('the quest kind JSON Schemas', () => {
  it.each(FILES)('%s.json points to its schema, and the schema describes every field in it', (name, file, schema) => {
    expect(file.$schema).toBe(`./schemas/${name}.schema.json`)
    expect(Object.keys(file).filter((key) => !(key in schema.properties))).toEqual([])
  })

  it('describes every field a boss quest in the list may have', () => {
    expect(Object.keys(bossSchema.properties.quests.items.properties).sort()).toEqual(['challengeRating', 'name', 'place', 'reward', 'stops', 'villain', 'weight'])
  })
})
