/**
 * The whole-library story check (storyCheck.ts): mistakes that only show when all the
 * events are looked at together, or that need the real files (pictures, boss stats).
 * Each mistake is one line naming the file, the event and (when it's in one) the choice.
 */
import { describe, expect, it } from 'vitest'
import { storyLibraryProblems, type StoryKnownNames } from '../storyCheck'
import { makeTestEvent, makeTestLibrary } from './testStory'
import type { StoryEvent } from '../types'

/** Every picture is there, and the Bone Abbot has a stat block, unless a test says otherwise. */
const KNOWN: StoryKnownNames = { hasEventImage: () => true, bossesWithStats: ['the Bone Abbot'] }

/** The problems for a library of these events (and the test library's one villain, the Bone Abbot). */
const problemsOf = (events: StoryEvent[], known: StoryKnownNames = KNOWN): string[] => {
  return storyLibraryProblems(makeTestLibrary({ events }), known)
}

describe('storyLibraryProblems', () => {
  it('finds nothing wrong with a plain event', () => {
    expect(problemsOf([makeTestEvent()])).toEqual([])
  })

  it('reports two events with the same id', () => {
    expect(problemsOf([makeTestEvent({ id: 'wolves' }), makeTestEvent({ id: 'wolves' })])).toEqual([
      'events.json, event "wolves": another event has the same id (each event needs its own)',
    ])
  })

  it('reports a twin group with only one event in it', () => {
    expect(problemsOf([makeTestEvent({ id: 'wolves', twin: 'pack' })])).toEqual([
      'events.json, event "wolves": it’s the only event in the twin group "pack" (a twin needs at least one other event with the same "twin"; leave "twin" out if it has none)',
    ])
  })

  it('is happy with a twin group of two', () => {
    expect(problemsOf([makeTestEvent({ id: 'a', twin: 'pack' }), makeTestEvent({ id: 'b', twin: 'pack' })])).toEqual([])
  })

  it('reports a picture that isn’t in public/art/events/', () => {
    const known = { ...KNOWN, hasEventImage: (name: string) => name === 'wolves' }
    expect(problemsOf([makeTestEvent({ id: 'a', image: 'wolvs' }), makeTestEvent({ id: 'b', image: 'wolves' })], known)).toEqual([
      'events.json, event "a": the picture "wolvs" isn’t in public/art/events/ (it needs a file named wolvs.png)',
    ])
  })

  it('reports an event no villain’s quests fit that aid quests can’t meet either', () => {
    expect(problemsOf([makeTestEvent({ id: 'a', family: 'drakes' })])).toEqual([
      'events.json, event "a": no quest can ever meet it: no villain’s quests fit its "bosses" and "family" (see villainFamilies in pieces.json), and aid quests only meet events with neither',
    ])
  })

  it('doesn’t report a turned-off event (weight 0) as unreachable', () => {
    expect(problemsOf([makeTestEvent({ id: 'a', family: 'drakes', weight: 0 })])).toEqual([])
  })

  it('reports an event or choice that needs a run tag no choice ever gives', () => {
    const needsTag = makeTestEvent({
      id: 'a',
      requires: { hasTag: 'wolf_friends' },
      choices: [{ label: 'Howl', tags: ['bold'], requires: { all: [{ party: 1 }, { hasTag: 'owl_friends' }] }, chosen: ['Owls come.'] }],
    })
    expect(problemsOf([needsTag])).toEqual([
      'events.json, event "a": no quest can ever meet it: it needs the run tag "wolf_friends", which no choice gives with { "addTag": "wolf_friends" }',
      'events.json, event "a", choice 1 ("Howl"): no quest can ever show it: it needs the run tag "owl_friends", which no choice gives with { "addTag": "owl_friends" }',
    ])
  })

  it('is happy when some choice gives the tag, even inside an if', () => {
    const gives = makeTestEvent({ id: 'b', choices: [{ label: 'Feed', tags: ['bold'], chosen: [{ if: { chance: 0.5 }, then: [{ addTag: 'wolf_friends' }] }] }] })
    expect(problemsOf([makeTestEvent({ id: 'a', requires: { hasTag: 'wolf_friends' } }), gives])).toEqual([])
  })

  it('reports a villain with no stat block, and a stat block for no villain', () => {
    expect(problemsOf([makeTestEvent()], { ...KNOWN, bossesWithStats: ['the Bone Abot'] })).toEqual([
      'events.json, villain "the Bone Abbot": has no stat block in BOSSES (src/config/bosses.ts), so it would fight like a plain skeleton',
      'src/config/bosses.ts: BOSSES has "the Bone Abot", which isn’t one of the villains in events.json',
    ])
  })
})
