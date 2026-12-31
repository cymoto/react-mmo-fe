/**
 * Which story events an expedition meets (expeditionEvents.ts): at its stops, the events with no
 * boss or villain and the site events; at its last stop, its resource's haul events. Usual and aid
 * quests never meet a site or haul event.
 */
import { describe, expect, it } from 'vitest'
import { makeTestEvent, makeTestLibrary } from '../../story/tests/testStory'
import { isAidEvent } from '../../aid/aidEvents'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { haulStopEvents, isExpeditionOnly, tripStopEvents } from '../expeditionEvents'

const plain = makeTestEvent({ id: 'plain' })
const bossy = makeTestEvent({ id: 'bossy', bosses: ['the Bone Abbot'] })
const cave = makeTestEvent({ id: 'cave', site: [{ inside: 'ghosts' }] })
const arrowsCave = makeTestEvent({ id: 'arrows_cave', site: [{ inside: 'ghosts' }], expeditionFor: ['arrows'] })
const copperHaul = makeTestEvent({ id: 'copper_haul', haulFor: 'copper' })
const arrowsHaul = makeTestEvent({ id: 'arrows_haul', haulFor: 'arrows' })
const library = makeTestLibrary({ events: [plain, bossy, cave, arrowsCave, copperHaul, arrowsHaul] })

describe('isExpeditionOnly', () => {
  it('is true for site and haul events, which usual and aid quests never meet', () => {
    expect([plain, cave, copperHaul].map(isExpeditionOnly)).toEqual([false, true, true])
    expect([plain, cave, copperHaul].map(isAidEvent)).toEqual([true, false, false])
  })
})

describe('tripStopEvents', () => {
  it('has the events with no villain and the site events, but no haul events', () => {
    expect(tripStopEvents(library, 'copper').map((event) => event.id)).toEqual(['plain', 'cave', 'arrows_cave'])
  })

  it('makes an event for the trip’s resource likelier', () => {
    const forArrows = tripStopEvents(library, 'arrows').find((event) => event.id === 'arrows_cave')!
    const forCopper = tripStopEvents(library, 'copper').find((event) => event.id === 'arrows_cave')!
    expect(forArrows.weight).toBe(EXPEDITION_KIND.forResourceBoost)
    expect(forCopper.weight).toBe(1)
  })
})

describe('haulStopEvents', () => {
  it('has only the haul events for the trip’s resource', () => {
    expect(haulStopEvents(library, 'arrows').map((event) => event.id)).toEqual(['arrows_haul'])
  })
})
