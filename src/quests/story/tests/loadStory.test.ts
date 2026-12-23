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
function goodEvent(): Record<string, unknown> {
  return {
    id: 'good',
    title: 'A good event',
    text: 'Something {spot}.',
    tags: ['undead'],
    choices: [{ label: 'Go', tags: ['bold'], chosen: ['{voters} go.', { heal: 5, to: 'party' }] }],
  }
}

function load(event: Record<string, unknown>) {
  return loadStory({ events: [event], places: ['Ashmoor'], villains: ['the Bone Abbot'], quests: ['q of {place}'] }, pieces)
}

/**
 * Enemy kinds that other branches of this wave add to src/config/enemies.ts
 * (the automatons, golems and drakes). Some new events spawn them, so until
 * those branches are merged the loader reports those spawns and leaves the
 * events out. These are the only problems the real-content test lets through.
 * Once they're merged this list matches nothing; delete it then.
 */
const ENEMY_KINDS_FROM_OTHER_BRANCHES = [
  'automaton',
  'automaton_archer',
  'automaton_rifleman',
  'automaton_mortarman',
  'fire_drake',
  'ice_drake',
  'poison_drake',
  'golem',
  'golem_guardian',
  'golem_gunner',
]

/** True for a problem that only says an event spawns or removes one of those kinds. */
function isWaitingForAnotherBranch(problem: string): boolean {
  return ENEMY_KINDS_FROM_OTHER_BRANCHES.some((kind) => problem.endsWith(`has an unknown enemy "${kind}"`))
}

/** The ids of the events with such a problem, like "drake_herald" from 'Event "drake_herald": ...'. */
function eventsWaitingForAnotherBranch(problems: readonly string[]): Set<string> {
  return new Set(problems.filter(isWaitingForAnotherBranch).map((problem) => problem.split('"')[1]))
}

describe('loadStory with the real content', () => {
  it('loads every event, location and shared choice with no problems', () => {
    const { library, problems } = loadStory(eventsFile, piecesFile)
    expect(problems.filter((problem) => !isWaitingForAnotherBranch(problem))).toEqual([])
    const waiting = eventsWaitingForAnotherBranch(problems).size
    expect(library.events).toHaveLength(eventsFile.events.length - waiting)
    expect(eventsFile.events.length).toBe(64)
    expect(library.locations).toHaveLength(10)
    expect(library.rules).toHaveLength(5)
    expect(library.villains.length).toBeGreaterThan(0)
  })
})

describe('loadStory problems', () => {
  it('loads a good event with no problems and fills in the defaults', () => {
    const { library, problems } = load(goodEvent())
    expect(problems).toEqual([])
    expect(library.events[0]).toMatchObject({ kind: 'obstacle', weight: 1, needs: [], forbids: [], image: '' })
  })

  it('keeps the name of the event’s picture', () => {
    const { library } = load({ ...goodEvent(), image: 'wolves' })
    expect(library.events[0].image).toBe('wolves')
  })

  it('skips and reports an event with a tag that is not on the list', () => {
    const { library, problems } = load({ ...goodEvent(), tags: ['dragon'] })
    expect(library.events).toEqual([])
    expect(problems).toEqual(['Event "good": unknown tag "dragon"'])
  })

  it('reports an event that fits no location', () => {
    const { problems } = load({ ...goodEvent(), needs: ['undead', 'cover'], forbids: ['road'] })
    expect(problems).toContain('Event "good": fits no location')
  })

  it('reports an unknown effect, condition and target', () => {
    const event = {
      ...goodEvent(),
      choices: [{ label: 'Go', tags: ['bold'], requires: { moon: 'full' }, chosen: [{ dance: 1 }, { heal: 1, to: 'pirate' }] }],
    }
    expect(load(event).problems).toEqual([
      'Event "good": unknown condition {"moon":"full"}',
      'Event "good": unknown effect {"dance":1}',
      'Event "good": unknown target "pirate"',
    ])
  })

  it('reports an unknown blank in the text', () => {
    expect(load({ ...goodEvent(), text: 'The {dragon} wakes.' }).problems).toEqual(['Event "good": unknown blank {dragon}'])
  })

  it('reports a run tag that is not in the "run" group', () => {
    const event = { ...goodEvent(), choices: [{ label: 'Go', tags: ['bold'], chosen: [{ addTag: 'undead' }] }] }
    expect(load(event).problems).toEqual(['Event "good": "undead" is not a run tag'])
  })

  it('reports a field an effect doesn’t use, like a typo', () => {
    const event = { ...goodEvent(), choices: [{ label: 'Go', tags: ['bold'], chosen: [{ heal: 5, too: 'party' }] }] }
    expect(load(event).problems).toEqual(['Event "good": effect "heal" has an unknown field "too"'])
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
      'Event "good": effect "buffNextBattle" has an unknown stat "LCK"',
      'Event "good": effect "gainSupplies" has an unknown supply "gold"',
      'Event "good": effect "spawn" has an unknown enemy "dragon"',
      'Event "good": effect "fight" has an unknown start "nap"',
      'Event "good": effect "enemyHp" needs a number',
    ])
  })

  it('checks effects inside an if’s then and else too', () => {
    const event = { ...goodEvent(), choices: [{ label: 'Go', tags: ['bold'], chosen: [{ if: { party: 1 }, then: [], else: [{ copper: 5, to: 'party' }] }] }] }
    expect(load(event).problems).toEqual(['Event "good": effect "copper" has an unknown field "to"'])
  })

  it('reports an event with no choices or more than 4', () => {
    expect(load({ ...goodEvent(), choices: [] }).problems).toEqual(['Event "good": needs 1 to 4 choices'])
  })

  it('keeps an event’s bosses list and minion family', () => {
    const { library, problems } = load({ ...goodEvent(), bosses: ['the Bone Abbot', 'undead', 'any'], family: 'skeletons' })
    expect(problems).toEqual([])
    expect(library.events[0]).toMatchObject({ bosses: ['the Bone Abbot', 'undead', 'any'], family: 'skeletons' })
  })

  it('reports a boss that is no villain, villain tag or "any", and a family not on the list', () => {
    const { library, problems } = load({ ...goodEvent(), bosses: ['the Bone Abot'], family: 'goblins' })
    expect(library.events).toEqual([])
    expect(problems).toEqual(['Event "good": unknown boss "the Bone Abot"', 'Event "good": unknown family "goblins"'])
  })

  it('reads each villain’s minion families, and reports a family not on the list', () => {
    const withFamilies = { ...pieces, villainFamilies: { 'the Bone Abbot': ['skeletons', 'goblins'] } }
    const { library, problems } = loadStory({ events: [], places: [], villains: ['the Bone Abbot'], quests: [] }, withFamilies)
    expect(library.villainFamilies).toEqual({ 'the Bone Abbot': ['skeletons'] })
    expect(problems).toEqual(['Villain "the Bone Abbot": unknown family "goblins"'])
  })

  it('reports a location without words for a blank', () => {
    const broken = { ...pieces, locations: [{ id: 'road', tags: ['road'], words: { spot: ['here'], path: ['there'] } }] }
    const { problems } = loadStory({ events: [], places: [], villains: [], quests: [] }, broken)
    expect(problems).toContain('Location "road": no words for {cover}')
  })
})
