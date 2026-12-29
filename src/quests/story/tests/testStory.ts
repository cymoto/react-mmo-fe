/**
 * Small made-up story content for tests, so a test can say exactly which
 * events and locations exist. Only test files use this.
 */
import type { Location, SharedRule, StoryEvent, StoryLibrary } from '../types'

export const makeTestEvent = (overrides: Partial<StoryEvent> = {}): StoryEvent => {
  return {
    id: 'test_event',
    title: 'A test',
    text: 'Something happens {spot}.',
    kind: 'obstacle',
    tags: [],
    needs: [],
    forbids: [],
    weight: 1,
    image: '',
    setup: '',
    aftermath: '',
    choices: [{ label: 'Push on', tags: ['bold'], chosen: ['You push on along {path}.'] }],
    ...overrides,
  }
}

export const makeTestLocation = (overrides: Partial<Location> = {}): Location => {
  return {
    id: 'road',
    weight: 1,
    tags: ['road', 'open'],
    words: { spot: ['beside the road'], path: ['the road'], cover: ['hedgerows'] },
    ...overrides,
  }
}

export const makeTestLibrary = (overrides: Partial<StoryLibrary> = {}): StoryLibrary => {
  const rules: SharedRule[] = []
  return {
    events: [makeTestEvent()],
    locations: [makeTestLocation()],
    rules,
    villainTags: {},
    villainFamilies: {},
    villains: ['the Bone Abbot'],
    places: ['Ashmoor'],
    questNames: ['the stolen bell of {place}'],
    ...overrides,
  }
}
