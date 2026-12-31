import { describe, expect, it } from 'vitest'
import eventsFile from '../data/events.json'
import piecesFile from '../data/pieces.json'
import { loadStory } from '../loadStory'

/** A small pieces file with one location, for the tests that check one problem at a time. */
const pieces = {
  tags: {
    location: { road: 'a road', cover: 'places to hide' },
    thing: { undead: 'the walking dead' },
    kind: { obstacle: 'in the way', discovery: 'can be left' },
    approach: { bold: 'rush in', leave: 'walk away' },
    run: { wolf_friends: 'fed the wolves' },
  },
  locations: [{ id: 'road', tags: ['road', 'cover'], words: { spot: ['by the road'], path: ['the road'], cover: ['ditches'] } }],
  rules: [{ id: 'leave_it', needs: ['discovery'], label: 'Leave it be', tags: ['leave'], chosen: ['You leave.'] }],
  villainTags: { 'the Bone Abbot': ['undead'] },
  families: { skeletons: 'skeletons and other walking dead' },
}

/** One event that loads fine. Each test breaks one thing about it. */
const goodEvent = (): Record<string, unknown> => {
  return {
    id: 'good',
    title: 'A good event',
    text: 'Something {spot}.',
    tags: ['undead'],
    choices: [{ label: 'Go', tags: ['bold'], chosen: ['{voters} go.', { heal: 5, to: 'party' }] }],
  }
}

const load = (event: Record<string, unknown>) => {
  return loadStory({ events: [event], places: ['Ashmoor'], villains: ['the Bone Abbot'] }, pieces)
}

describe('loadStory with the real content', () => {
  it('loads every event, location and shared choice with no problems', () => {
    const { library, problems } = loadStory(eventsFile, piecesFile)
    expect(problems).toEqual([])
    expect(library.events).toHaveLength(eventsFile.events.length)
    // 66 quest events, plus 6 expedition sites and 7 haul events (one per resource).
    expect(eventsFile.events.length).toBe(79)
    expect(library.locations).toHaveLength(10)
    expect(library.rules).toHaveLength(5)
    expect(library.villains.length).toBeGreaterThan(0)
  })
})

describe('loadStory problems', () => {
  it('loads a good event with no problems and fills in the defaults, keeping the name of its picture if it has one', () => {
    const { library, problems } = load(goodEvent())
    expect(problems).toEqual([])
    expect(library.events[0]).toMatchObject({ kind: 'obstacle', weight: 1, needs: [], forbids: [], image: '' })
    expect(load({ ...goodEvent(), image: 'wolves' }).library.events[0].image).toBe('wolves')
  })

  it('skips and reports an event with a tag that is not on the list', () => {
    const { library, problems } = load({ ...goodEvent(), tags: ['dragon'] })
    expect(library.events).toEqual([])
    expect(problems).toEqual(['events.json, event "good": unknown tag "dragon"'])
  })

  it('reports an event that fits no location', () => {
    const { problems } = load({ ...goodEvent(), needs: ['undead', 'cover'], forbids: ['road'] })
    expect(problems).toContain('events.json, event "good": fits no location')
  })

  it('reports an unknown effect, condition and target', () => {
    const event = {
      ...goodEvent(),
      choices: [{ label: 'Go', tags: ['bold'], requires: { moon: 'full' }, chosen: [{ dance: 1 }, { heal: 1, to: 'pirate' }] }],
    }
    expect(load(event).problems).toEqual([
      'events.json, event "good", choice 1 ("Go"): unknown condition {"moon":"full"}',
      'events.json, event "good", choice 1 ("Go"): unknown effect {"dance":1}',
      'events.json, event "good", choice 1 ("Go"): unknown target "pirate"',
    ])
  })

  // One broken thing in the good event, and the one problem it reports.
  it.each([
    ['an unknown blank in the text', { text: 'The {dragon} wakes.' }, 'events.json, event "good": unknown blank {dragon}'],
    ['a run tag that is not in the "run" group', { choices: [{ label: 'Go', tags: ['bold'], chosen: [{ addTag: 'undead' }] }] }, 'events.json, event "good", choice 1 ("Go"): "undead" is not a run tag'],
    ['a field an effect doesn’t use, like a typo', { choices: [{ label: 'Go', tags: ['bold'], chosen: [{ heal: 5, too: 'party' }] }] }, 'events.json, event "good", choice 1 ("Go"): effect "heal" has an unknown field "too"'],
  ])('reports %s', (_what, change, problem) => {
    expect(load({ ...goodEvent(), ...change }).problems).toEqual([problem])
  })

  it('reports effect values the game doesn’t know', () => {
    const steps = [
      { buffNextBattle: 'LCK', add: 1 },
      { gainSupplies: 'gold', amount: 5 },
      { spawn: 'dragon' },
      { fight: 'nap' },
      { enemyHp: 'lots' },
    ]
    const event = { ...goodEvent(), choices: [{ label: 'Go', tags: ['bold'], chosen: steps }] }
    expect(load(event).problems).toEqual([
      'events.json, event "good", choice 1 ("Go"): effect "buffNextBattle" has an unknown stat "LCK"',
      'events.json, event "good", choice 1 ("Go"): effect "gainSupplies" has an unknown supply "gold"',
      'events.json, event "good", choice 1 ("Go"): effect "spawn" has an unknown enemy "dragon"',
      'events.json, event "good", choice 1 ("Go"): effect "fight" has an unknown start "nap"',
      'events.json, event "good", choice 1 ("Go"): effect "enemyHp" needs a number',
    ])
  })

  it('checks effects inside an if’s then and else too', () => {
    const event = { ...goodEvent(), choices: [{ label: 'Go', tags: ['bold'], chosen: [{ if: { party: 1 }, then: [], else: [{ copper: 5, to: 'party' }] }] }] }
    expect(load(event).problems).toEqual(['events.json, event "good", choice 1 ("Go"): effect "copper" has an unknown field "to"'])
  })

  it('reports an event with no choices or more than 4', () => {
    expect(load({ ...goodEvent(), choices: [] }).problems).toEqual(['events.json, event "good": needs 1 to 4 choices'])
  })

  it('keeps an event’s bosses list and minion family', () => {
    const { library, problems } = load({ ...goodEvent(), bosses: ['the Bone Abbot', 'undead', 'any'], family: 'skeletons' })
    expect(problems).toEqual([])
    expect(library.events[0]).toMatchObject({ bosses: ['the Bone Abbot', 'undead', 'any'], family: 'skeletons' })
  })

  it('reports a boss that is no villain, villain tag or "any", and a family not on the list', () => {
    const { library, problems } = load({ ...goodEvent(), bosses: ['the Bone Abot'], family: 'goblins' })
    expect(library.events).toEqual([])
    expect(problems).toEqual(['events.json, event "good": unknown boss "the Bone Abot"', 'events.json, event "good": unknown family "goblins"'])
  })

  it('reads each villain’s minion families, and reports a family not on the list', () => {
    const withFamilies = { ...pieces, villainFamilies: { 'the Bone Abbot': ['skeletons', 'goblins'] } }
    const { library, problems } = loadStory({ events: [], places: [], villains: ['the Bone Abbot'] }, withFamilies)
    expect(library.villainFamilies).toEqual({ 'the Bone Abbot': ['skeletons'] })
    expect(problems).toEqual(['pieces.json, villain "the Bone Abbot": unknown family "goblins"'])
  })

  it('reports a location without words for a blank', () => {
    const broken = { ...pieces, locations: [{ id: 'road', tags: ['road'], words: { spot: ['here'], path: ['there'] } }] }
    const { problems } = loadStory({ events: [], places: [], villains: [] }, broken)
    expect(problems).toContain('pieces.json, location "road": no words for {cover}')
  })
})

describe('loadStory catches values of the wrong type, empty text and typos in field names', () => {
  /** A good event's one choice, with some fields changed. */
  const withChoice = (change: Record<string, unknown>) => ({ ...goodEvent(), choices: [{ label: 'Go', tags: ['bold'], chosen: ['You go.'], ...change }] })

  // One broken thing in the good event, and the one problem it reports.
  it.each([
    ['a weight written as text', { weight: '2' }, 'events.json, event "good": "weight" needs a number of 0 or more, not "2"'],
    ['tags that aren’t a list', { tags: 'undead' }, 'events.json, event "good": "tags" needs a list of words like ["undead"], not "undead"'],
    ['a typo in a field’s name', { forbid: ['road'] }, 'events.json, event "good": unknown field "forbid"'],
    ['empty text', { text: '' }, 'events.json, event "good": "text" is empty'],
    ['a title that isn’t text', { title: 5 }, 'events.json, event "good": "title" needs text in "quotes", not 5'],
    ['choices that aren’t a list', { choices: { label: 'Go' } }, 'events.json, event "good": "choices" needs a list [ ... ] of choices'],
    ['a choice with an empty label', withChoice({ label: '' }), 'events.json, event "good", choice 1: "label" is empty'],
    ['a typo in a choice’s field', withChoice({ chose: [] }), 'events.json, event "good", choice 1 ("Go"): unknown field "chose"'],
    ['an outcome that isn’t a list', withChoice({ chosen: 'You go.' }), 'events.json, event "good", choice 1 ("Go"): "chosen" needs a list [ ... ] of steps'],
    ['an empty line of narration', withChoice({ chosen: ['You go.', ''] }), 'events.json, event "good", choice 1 ("Go"): a line of narration is empty'],
    ['a step that is a number', withChoice({ chosen: [5] }), 'events.json, event "good", choice 1 ("Go"): a step needs to be text or an effect { ... }, not 5'],
  ])('reports %s', (_what, event, problem) => {
    const { library, problems } = load({ ...goodEvent(), ...event })
    expect(problems).toEqual([problem])
    expect(library.events).toEqual([])
  })

  it('names an event with no id by its place in the list', () => {
    const { id: _id, ...noId } = goodEvent()
    expect(load(noId).problems).toEqual(['events.json, event 1 ("A good event"): "id" is missing'])
  })

  it('reports a field it doesn’t know at the top of events.json (like the quest names, which moved to bossQuests.json)', () => {
    const { problems } = loadStory({ events: [], places: [], villains: [], quests: ['the bell of {place}'] }, pieces)
    expect(problems).toEqual(['events.json: unknown field "quests" (quest names live in src/quests/kinds/data/bossQuests.json now)'])
  })
})
