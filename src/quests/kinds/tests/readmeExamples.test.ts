/**
 * Every example in src/quests/kinds/data/README.md works. Each ```json block is one of: a quest
 * for the boss quest list, a whole camp quest file, an aid quest route, or what an expedition site holds, and each must read
 * with no mistakes. A block that is none of these fails, so a new kind of example gets a check too.
 */
import { describe, expect, it } from 'vitest'
import readme from '../data/README.md?raw'
import { snippetProblems } from '../kindSnippets'
import { jsonBlocks } from '../../story/tests/readmeParts'

describe('the quest kinds README’s examples', () => {
  const examples = jsonBlocks(readme)

  it('has examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(4)
  })

  it.each(examples.map((example, index) => [index + 1, example]))('example %i reads with no mistakes', (_number, example) => {
    expect(snippetProblems(example)).toEqual([])
  })
})
