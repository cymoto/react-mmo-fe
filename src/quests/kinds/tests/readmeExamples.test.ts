/**
 * Every example in src/quests/kinds/data/README.md works. Each ```json block is one of: a quest
 * for the boss quest list, a whole camp quest file, an aid quest route, or what an expedition site holds, and each must read
 * with no mistakes. A block that is none of these fails, so a new kind of example gets a check too.
 */
import { describe, expect, it } from 'vitest'
import readme from '../data/README.md?raw'
import bossFile from '../data/bossQuests.json'
import aidFile from '../data/aidQuests.json'
import expeditionFile from '../data/expeditions.json'
import { bossQuestStoryProblems, readBossQuests } from '../bossQuestKind'
import { readCampQuests } from '../campQuestKind'
import { readAidQuests } from '../aidQuestKind'
import { readExpeditions } from '../expeditionKind'
import { STORY } from '../../story/library'
import { isFields } from '../jsonReader'
import { jsonBlocks } from '../../story/tests/readmeParts'

/** The mistakes in one README example, read as the kind of thing it looks like. */
const exampleProblems = (example: unknown): string[] => {
  if (!isFields(example)) return ['the example isn’t an object { ... }']
  if ('rewardBonus' in example) return readCampQuests(example).problems
  if ('foe' in example && 'enemies' in example) return readExpeditions({ ...expeditionFile, insides: { ...expeditionFile.insides, example } }).problems
  if ('label' in example && 'stops' in example) return readAidQuests({ ...aidFile, routes: { ...aidFile.routes, ground: example } }).problems
  if ('name' in example) {
    const { kind, problems } = readBossQuests({ ...bossFile, quests: [example] })
    return [...problems, ...bossQuestStoryProblems(kind, STORY.villains)]
  }
  return [`the README has an example this test doesn’t know how to check: ${JSON.stringify(example)}`]
}

describe('the quest kinds README’s examples', () => {
  const examples = jsonBlocks(readme)

  it('has examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(4)
  })

  it.each(examples.map((example, index) => [index + 1, example]))('example %i reads with no mistakes', (_number, example) => {
    expect(exampleProblems(example)).toEqual([])
  })
})
