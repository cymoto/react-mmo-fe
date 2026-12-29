/**
 * Checks on the real story content: which events each boss's quests can meet.
 * (forVillain.test.ts tests the rules themselves with made-up events.)
 */
import { describe, expect, it } from 'vitest'
import eventsFile from '../data/events.json'
import piecesFile from '../data/pieces.json'
import { isForVillain, villainOf } from '../forVillain'
import { loadStory } from '../loadStory'
import type { StoryEvent } from '../types'

const library = loadStory(eventsFile, piecesFile).library
/**
 * Every event as written in events.json, read the way the loader reads it.
 * Some new events spawn enemy kinds that are added on other branches, and the
 * loader leaves those out until they're merged, so these checks read the file itself.
 */
const allEvents = eventsFile.events as unknown as StoryEvent[]

/** The ids of the events this villain's quests can meet. */
const eventIdsFor = (villain: string): string[] => {
  return allEvents.filter((event) => isForVillain(event, villainOf(villain, library))).map((event) => event.id)
}

/** Every kind an event's choices spawn, inside if/then/else too. */
const spawnsIn = (event: StoryEvent): string[] => {
  const kinds: string[] = []
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk)
    else if (typeof value === 'object' && value !== null) {
      const step = value as Record<string, unknown>
      if (typeof step.spawn === 'string') kinds.push(step.spawn)
      Object.values(step).forEach(walk)
    }
  }
  walk(event.choices)
  return kinds
}

describe('the new bosses', () => {
  it('can be rolled on the quest board, with their tags and minion families', () => {
    expect(library.villains).toEqual(expect.arrayContaining(['Dr Warmachine', 'Naeruhn']))
    expect(library.villainTags['Dr Warmachine']).toEqual(['machines'])
    expect(library.villainTags.Naeruhn).toEqual(['dragon'])
    expect(library.villainFamilies['Dr Warmachine']).toEqual(['automatons'])
    expect(library.villainFamilies.Naeruhn).toEqual(['skeletons', 'golems', 'drakes'])
  })
})

describe('skeleton events', () => {
  it('the skeleton herald is a skeleton event, so Dr Warmachine never meets it', () => {
    expect(allEvents.find((event) => event.id === 'herald')?.family).toBe('skeletons')
    expect(eventIdsFor('Dr Warmachine')).not.toContain('herald')
    expect(eventIdsFor('Naeruhn')).toContain('herald')
    expect(eventIdsFor('the Bone Abbot')).toContain('herald')
  })

  it('every event that brings skeletons or other undead into the battle is a skeleton event', () => {
    const undeadKinds = ['skeleton', 'skeleton_archer', 'armored_skeleton', 'bone_hound', 'necromancer', 'wraith', 'powder_keg', 'ice_wizard']
    const bringsUndead = allEvents.filter((event) => spawnsIn(event).some((kind) => undeadKinds.includes(kind)))
    expect(bringsUndead.length).toBeGreaterThan(0)
    for (const event of bringsUndead) expect([event.id, event.family]).toEqual([event.id, 'skeletons'])
  })
})

describe('Dr Warmachine’s quests', () => {
  it('meet the automaton herald and other automaton events, and no skeleton, golem or drake events', () => {
    const ids = eventIdsFor('Dr Warmachine')
    expect(ids).toContain('automaton_herald')
    const families = allEvents.filter((event) => ids.includes(event.id)).map((event) => event.family)
    expect(families.filter((family) => family === 'automatons').length).toBeGreaterThanOrEqual(3)
    expect(families).not.toEqual(expect.arrayContaining(['skeletons']))
    expect(families).not.toEqual(expect.arrayContaining(['golems']))
    expect(families).not.toEqual(expect.arrayContaining(['drakes']))
  })

  it('the automaton events bring automatons, not skeletons', () => {
    const automatonEvents = allEvents.filter((event) => event.family === 'automatons')
    for (const event of automatonEvents) {
      for (const kind of spawnsIn(event)) expect(kind.startsWith('automaton')).toBe(true)
    }
  })
})

describe('Naeruhn’s quests', () => {
  it('meet the drake herald, golem and drake events, and skeleton events too', () => {
    const ids = eventIdsFor('Naeruhn')
    expect(ids).toEqual(expect.arrayContaining(['drake_herald', 'herald']))
    const families = allEvents.filter((event) => ids.includes(event.id)).map((event) => event.family)
    expect(families.filter((family) => family === 'golems').length).toBeGreaterThanOrEqual(2)
    expect(families.filter((family) => family === 'drakes').length).toBeGreaterThanOrEqual(3)
    expect(families).not.toEqual(expect.arrayContaining(['automatons']))
  })

  it('the golem and drake events bring golems and drakes', () => {
    const golemKinds = ['golem', 'golem_guardian', 'golem_gunner']
    const drakeKinds = ['fire_drake', 'ice_drake', 'poison_drake']
    for (const event of allEvents.filter((e) => e.family === 'golems')) {
      for (const kind of spawnsIn(event)) expect(golemKinds).toContain(kind)
    }
    for (const event of allEvents.filter((e) => e.family === 'drakes')) {
      for (const kind of spawnsIn(event)) expect(drakeKinds).toContain(kind)
    }
  })

  it('the old bosses never meet the new families’ events', () => {
    const ids = eventIdsFor('the Bone Abbot')
    const families = allEvents.filter((event) => ids.includes(event.id)).map((event) => event.family)
    for (const family of ['automatons', 'golems', 'drakes']) expect(families).not.toContain(family)
  })
})
