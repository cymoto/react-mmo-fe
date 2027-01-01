import { describe, expect, it } from 'vitest'
import { storyTemplateProblems } from '../storyTemplates'
import type { StoryKnownNames } from '../storyCheck'

/** Tiny story files that are fine on their own. */
const files = {
  events: { events: [], places: ['Ashmoor'], villains: [] },
  pieces: {
    tags: { location: { road: 'a road' }, thing: { person: 'someone' }, kind: { obstacle: '', discovery: '' }, approach: { bold: '' }, run: {} },
    locations: [{ id: 'road', tags: ['road'], words: { spot: ['by the road'], path: ['the road'], cover: ['ditches'] } }],
  },
}
const known: StoryKnownNames = { hasEventImage: () => true, bossesWithStats: [] }
const event = { id: 'starter', title: 'A starter', image: '', text: 'Hi {spot}.', tags: ['person'], choices: [{ label: 'Go', tags: ['bold'], chosen: ['You go.'] }] }

describe('the story starter files', () => {
  it('finds nothing wrong with a good starter, checked as if pasted into its list', () => {
    expect(storyTemplateProblems({ './data/templates/event.json': event }, files, known)).toEqual([])
  })

  it('names the starter file in front of each mistake it would have once pasted in', () => {
    const broken = { ...event, tags: ['persn'] }
    expect(storyTemplateProblems({ './data/templates/event.json': broken }, files, known)).toEqual([
      'templates/event.json: events.json, event "starter", tags[0]: unknown tag "persn" (did you mean "person"?); allowed: road, person, obstacle, discovery, bold',
    ])
  })

  it('puts a location starter in pieces.json’s locations', () => {
    const location = { id: 'lane', tags: ['rode'], words: { spot: ['here'], path: ['there'], cover: ['hedges'] } }
    expect(storyTemplateProblems({ './data/templates/location.json': location }, files, known)).toEqual([
      'templates/location.json: pieces.json, location "lane", tags[0]: unknown tag "rode" (did you mean "road"?); allowed: road, person, obstacle, discovery, bold',
    ])
  })

  it('says so when a starter’s name doesn’t say which list it goes in', () => {
    expect(storyTemplateProblems({ './data/templates/thing.json': event }, files, known)).toEqual([
      'templates/thing.json: its name needs to start with event, expedition, sharedChoice, location (that says which list it goes in)',
    ])
  })
})
