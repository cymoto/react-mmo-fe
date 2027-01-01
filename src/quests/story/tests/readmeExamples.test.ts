/**
 * Every example in src/quests/story/data/README.md works: each event in a ```json block loads
 * with no mistakes beside the real events, and each row of the "Every effect" and "Every
 * condition" tables loads too. The tables must also list every effect and condition there is,
 * so the README can't fall behind the code.
 */
import { describe, expect, it } from 'vitest'
import readme from '../data/README.md?raw'
import eventsFile from '../data/events.json'
import piecesFile from '../data/pieces.json'
import { loadStory } from '../loadStory'
import { EFFECTS } from '../effects'
import { CONDITION_NAMES } from '../conditions'
import { storyLibraryProblems } from '../storyCheck'
import { STORY_KNOWN_NAMES } from '../../../contentCheck/knownFiles'
import { jsonBlocks, tableExamples } from './readmeParts'

/** The real events.json with these events added at the end of its list. */
const loadWithRealEvents = (extra: unknown[]) => {
  return loadStory({ ...eventsFile, events: [...eventsFile.events, ...extra] }, piecesFile)
}

/** An event with one choice, for trying one effect or condition from a table. */
const eventTrying = (id: string, choice: Record<string, unknown>) => {
  return { id, title: 'A README example', text: 'Something happens {spot}.', tags: ['person'], choices: [{ label: 'Go', tags: ['bold'], chosen: ['You go.'], ...choice }] }
}

describe('the story README’s examples', () => {
  const examples = jsonBlocks(readme).flatMap((block) => (Array.isArray(block) ? block : [block]))

  it('has example events', () => {
    expect(examples.length).toBeGreaterThan(5)
  })

  it('every example event loads with no mistakes, beside the real ones', () => {
    const { library, problems } = loadWithRealEvents(examples)
    expect(problems).toEqual([])
    expect(library.events).toHaveLength(eventsFile.events.length + examples.length)
    expect(storyLibraryProblems(library, STORY_KNOWN_NAMES)).toEqual([])
  })

  it('the "Every effect" table lists every effect, and each example loads', () => {
    const rows = tableExamples(readme, 'Every effect')
    expect(rows.map((row) => row.name).filter((name) => name !== 'narration').sort()).toEqual(Object.keys(EFFECTS).sort())
    const events = rows.map((row, index) => eventTrying(`readme_effect_${index}`, { chosen: [row.example] }))
    expect(loadWithRealEvents(events).problems).toEqual([])
  })

  it('the "Every condition" table lists every condition, and each example loads', () => {
    const rows = tableExamples(readme, 'Every condition')
    expect(rows.map((row) => row.name).sort()).toEqual([...CONDITION_NAMES].sort())
    const events = rows.map((row, index) => eventTrying(`readme_condition_${index}`, { requires: row.example }))
    expect(loadWithRealEvents(events).problems).toEqual([])
  })
})
