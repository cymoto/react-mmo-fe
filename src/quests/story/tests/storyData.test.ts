/**
 * Runs every story check over the real events.json and pieces.json, so a mistake in the
 * story shows up here, by `npm test`, instead of in the game. Each mistake is one line
 * naming the file, the event and (when it's in one) the choice, like
 *   events.json, event "wolves", choice 2 ("Feed them"): unknown effect {"feed":1}
 *
 * The loader's own checks (loadStory.ts) look at each event alone; the library check
 * (storyCheck.ts) looks across all of them, and at the real pictures and boss stat blocks.
 */
import { describe, expect, it } from 'vitest'
import eventsFile from '../data/events.json'
import { STORY, STORY_PROBLEMS } from '../library'
import { storyLibraryProblems } from '../storyCheck'
import { EVENT_PICTURES, REAL_KNOWN_NAMES } from './realKnownNames'

describe('the real story files', () => {
  it('have no mistakes in any one event, location or shared choice (each line names the file, event and choice to fix)', () => {
    expect(STORY_PROBLEMS).toEqual([])
    // Nothing was skipped: every event in the file passed the loader's checks.
    expect(STORY.events).toHaveLength(eventsFile.events.length)
  })

  it('have no mistakes across the whole library (ids, twins, pictures, events no quest can meet, boss stats)', () => {
    expect(storyLibraryProblems(STORY, REAL_KNOWN_NAMES)).toEqual([])
  })

  it('found the event pictures (so the picture check really looks)', () => {
    expect(EVENT_PICTURES.has('wolves')).toBe(true)
  })
})
