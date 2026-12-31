/**
 * The story data check for expedition events (expeditionCheck.ts): each mistake names the event
 * (and the choice) and says how to fix it.
 */
import { describe, expect, it } from 'vitest'
import { makeTestEvent } from '../../story/tests/testStory'
import { expeditionEventProblems, expeditionRuleProblems } from '../expeditionCheck'

describe('expeditionEventProblems', () => {
  it('finds nothing wrong with a good site, a good haul event, or a usual event', () => {
    const site = makeTestEvent({ site: [{ inside: 'dragon', weight: 1 }, { inside: 'empty' }], choices: [{ label: 'Scout', requires: { scouted: false }, chosen: [{ scout: true }, { if: { siteIs: 'dragon' }, then: [{ haul: 5 }] }] }] })
    expect(expeditionEventProblems(site)).toEqual([])
    expect(expeditionEventProblems(makeTestEvent({ haulFor: 'food', expeditionFor: ['food'], choices: [{ label: 'Take it', chosen: [{ haul: 10 }, { battle: [{ kind: 'bandit' }] }] }] }))).toEqual([])
    expect(expeditionEventProblems(makeTestEvent())).toEqual([])
  })

  it('names a site, haul or resource the expeditions file doesn’t have', () => {
    const event = makeTestEvent({ id: 'cave', site: [{ inside: 'goblins' }], haulFor: 'gold', expeditionFor: ['wood'] })
    expect(expeditionEventProblems(event)).toEqual([
      'events.json, event "cave": "site" names "goblins", which isn’t in "insides" in src/quests/kinds/data/expeditions.json',
      'events.json, event "cave": "haulFor" needs a resource (copper, gunpowder, arrows, reverence, crystals, food or medicine), not "gold"',
      'events.json, event "cave": "expeditionFor" needs resources (copper, gunpowder, arrows, reverence, crystals, food or medicine), not "wood"',
    ])
  })

  it('names a site where nothing can be inside (every weight 0)', () => {
    expect(expeditionEventProblems(makeTestEvent({ id: 'cave', site: [{ inside: 'empty', weight: 0 }] }))).toEqual([
      'events.json, event "cave": every "site" weight is 0, so nothing can be inside',
    ])
  })

  it('names an expedition effect outside an expedition event', () => {
    const event = makeTestEvent({ id: 'shrine', choices: [{ label: 'Pray', chosen: [{ if: { chance: 0.5 }, then: [{ haul: 5 }] }] }] })
    expect(expeditionEventProblems(event)).toEqual([
      'events.json, event "shrine", choice 1 ("Pray"): effect "haul" only works on an expedition: give the event a "site" list or a "haulFor"',
    ])
  })

  it('names a site effect or condition in an event that isn’t a site', () => {
    const event = makeTestEvent({ id: 'hut', haulFor: 'arrows', choices: [{ label: 'Sneak', requires: { scouted: true }, chosen: [{ sneak: true }, { battle: 'site' }] }] })
    expect(expeditionEventProblems(event)).toEqual([
      'events.json, event "hut", choice 1 ("Sneak"): the condition "scouted" needs the event to be a site (give it a "site" list)',
      'events.json, event "hut", choice 1 ("Sneak"): effect "sneak" needs the event to be a site (give it a "site" list)',
      'events.json, event "hut", choice 1 ("Sneak"): effect "battle" with "site" needs the event to be a site (give it a "site" list)',
    ])
  })

  it('names a siteIs for something the site can’t hold', () => {
    const event = makeTestEvent({ id: 'cave', site: [{ inside: 'ghosts' }], choices: [{ label: 'Look', chosen: [{ if: { siteIs: 'dragon' }, then: ['Fire!'] }] }] })
    expect(expeditionEventProblems(event)).toEqual(['events.json, event "cave", choice 1 ("Look"): "siteIs" names "dragon", which this site’s "site" list never holds'])
  })

  it('names an expedition event no trip can meet, because it names a boss, a family or {villain}', () => {
    expect(expeditionEventProblems(makeTestEvent({ id: 'lair', site: [{ inside: 'dragon' }], bosses: ['Naeruhn'] }))).toEqual([
      'events.json, event "lair": no trip can ever meet it: an expedition event can’t have "bosses", a "family" or the {villain} blank',
    ])
  })
})

describe('expeditionRuleProblems', () => {
  it('names an expedition effect in a shared choice', () => {
    expect(expeditionRuleProblems({ id: 'grab', label: 'Grab it', chosen: [{ haul: 5 }] })).toEqual([
      'pieces.json, shared choice "grab": effect "haul" only works in an expedition event, not in a shared choice',
    ])
  })
})
