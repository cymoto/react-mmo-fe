import { describe, expect, it } from 'vitest'
import { emptySupplies } from '../../map/resources'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { setUpEventStop } from '../eventStop'
import { questAtTheGate } from '../questStart'
import { makeTestEvent, makeTestLibrary, makeTestLocation } from '../story/tests/testStory'
import type { StoryLibrary } from '../story/types'
import { bram, gameWith, mira, PLAIN_STATS, startAtEvent } from './testQuest'

const fork = makeTestEvent({
  id: 'fork',
  title: 'A fork near {place}',
  text: '{voters} reach a fork {spot}.',
  choices: [
    { label: 'Rest', tags: ['cautious'], chosen: ['You rest.'] },
    { label: 'Pray', tags: ['holy'], requires: { stat: 'FAI', atLeast: 5 }, chosen: ['You pray.'] },
  ],
})
const wolves = makeTestEvent({ id: 'wolves', title: 'Wolves' })
const library = makeTestLibrary({ events: [fork, wolves] })

/** A quest about to set up its first stop, for a game with Mira and Bram. */
const questBeforeFirstStop = (lib: StoryLibrary = library) => {
  const state = gameWith([mira, bram], lib)
  return { state, quest: questAtTheGate(state, state.questOffers[0], ['a1', 'a2'], emptySupplies()) }
}

describe('setUpEventStop', () => {
  it('fills in the place, the location words and the party names', () => {
    const quest = startAtEvent('fork', [mira, bram], library).activeQuest!
    expect(quest.event.title).toBe(`A fork near ${quest.place}`)
    expect(quest.event.text).toBe('Mira and Bram reach a fork beside the road.')
  })

  it('hides a choice the party can’t take, and shows it when someone can', () => {
    expect(startAtEvent('fork', [mira, bram], library).activeQuest!.event.choices.map((c) => c.label)).toEqual(['Rest'])
    const devout = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...PLAIN_STATS, faith: 5 } })
    expect(startAtEvent('fork', [devout, bram], library).activeQuest!.event.choices.map((c) => c.label)).toEqual(['Rest', 'Pray'])
  })

  it('never sets up an event that is turned off, that the party can’t meet, or that fits no location', () => {
    const off = makeTestEvent({ id: 'off', weight: 0 })
    const holyOnly = makeTestEvent({ id: 'holy_only', requires: { stat: 'FAI', atLeast: 9 } })
    const atSea = makeTestEvent({ id: 'at_sea', needs: ['sea'] })
    const lib = makeTestLibrary({ events: [off, holyOnly, atSea, wolves] })
    for (let seed = 0; seed < 20; seed++) {
      const state = gameWith([mira], lib, seed)
      const quest = questAtTheGate(state, state.questOffers[0], ['a1'], emptySupplies())
      expect(setUpEventStop(quest, state, lib).event.piece).toBe('wolves')
    }
  })

  it('only sets up events meant for the quest’s villain (its bosses list and minion family)', () => {
    const skeletonHerald = makeTestEvent({ id: 'skeleton_herald', family: 'skeletons' })
    const automatonHerald = makeTestEvent({ id: 'automaton_herald', family: 'automatons' })
    const otherBoss = makeTestEvent({ id: 'only_naeruhn', bosses: ['Naeruhn'] })
    const lib = makeTestLibrary({
      events: [skeletonHerald, automatonHerald, otherBoss],
      villains: ['Dr Warmachine'],
      villainTags: { 'Dr Warmachine': ['machines'] },
      villainFamilies: { 'Dr Warmachine': ['automatons'] },
    })
    for (let seed = 0; seed < 20; seed++) {
      const state = gameWith([mira], lib, seed)
      const quest = questAtTheGate(state, state.questOffers[0], ['a1'], emptySupplies())
      expect(setUpEventStop(quest, state, lib).event.piece).toBe('automaton_herald')
    }
  })

  it('remembers the scene and the location it used, and moves the dice on', () => {
    const { state, quest } = questBeforeFirstStop()
    const stop = setUpEventStop(quest, state, library)
    expect(stop.usedGroups).toEqual([stop.event.group])
    expect(stop.lastLocation).toBe('road')
    expect(stop.seed).not.toBe(quest.seed)
  })

  it('picks a scene not met yet while there is one', () => {
    const { state, quest } = questBeforeFirstStop()
    const stop = setUpEventStop({ ...quest, usedGroups: ['fork'] }, state, library)
    expect(stop.event.piece).toBe('wolves')
    expect(stop.usedGroups).toEqual(['fork', 'wolves'])
  })

  it('starts the scenes over once every one has been met', () => {
    const { state, quest } = questBeforeFirstStop()
    const stop = setUpEventStop({ ...quest, usedGroups: ['fork', 'wolves'] }, state, library)
    expect(stop.usedGroups).toEqual([stop.event.group])
  })

  it('likes to move on to another location than the last stop’s', () => {
    const lib = makeTestLibrary({ events: [wolves], locations: [makeTestLocation({ id: 'road' }), makeTestLocation({ id: 'field' })] })
    let moved = 0
    for (let seed = 0; seed < 40; seed++) {
      const state = gameWith([mira], lib, seed)
      const quest = questAtTheGate(state, state.questOffers[0], ['a1'], emptySupplies())
      if (setUpEventStop({ ...quest, lastLocation: 'road' }, state, lib).lastLocation === 'field') moved++
    }
    // The last location counts at a quarter, so "field" should win about 4 times in 5.
    expect(moved).toBeGreaterThan(24)
  })

  it('sets up the same stop from the same quest', () => {
    const { state, quest } = questBeforeFirstStop()
    expect(setUpEventStop(quest, state, library)).toEqual(setUpEventStop(quest, state, library))
  })
})
