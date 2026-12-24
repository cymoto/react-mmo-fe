import { describe, expect, it } from 'vitest'
import { STORY } from '../../quests/story/library'
import { eventEntry, eventGroups, sharedChoiceEntry } from '../eventEntries'

const event = (id: string) => STORY.events.find((each) => each.id === id)!
const facts = (id: string) => eventEntry(event(id)).facts

describe('event entries', () => {
  it('lists every quest event once, across the groups', () => {
    const ids = eventGroups().flatMap((group) => group.entries.map((entry) => entry.id))
    for (const each of STORY.events) expect(ids.filter((id) => id === `event-${each.id}`)).toHaveLength(1)
  })

  it('groups events by the minion family they are about, with the any-villain events first and the shared choices last', () => {
    const titles = eventGroups().map((group) => group.title)
    expect(titles[0]).toBe('Any villain')
    expect(titles).toContain('Skeletons')
    expect(titles).toContain('Automatons')
    expect(titles.at(-1)).toBe('Choices any event can get')
  })

  it('says which villains a family group is for', () => {
    const automatons = eventGroups().find((group) => group.title === 'Automatons')!
    expect(automatons.intro).toBe('Only on quests whose villain brings automatons: Dr Warmachine, Lich of Ehramast')
  })

  it('names the event by its title, with its picture', () => {
    const shrine = eventEntry(event('shrine'))
    expect(shrine.name).toBe('Wayside shrine')
    expect(shrine.picture).toBe('shrine')
  })

  it('says whether it is an obstacle or a discovery, and shows its text with the blanks marked', () => {
    expect(facts('shrine')).toContain('Discovery: the party can leave it be')
    expect(facts('automaton_herald')).toContain('Obstacle: the party must deal with it')
    expect(facts('automaton_herald').join(' ')).toContain('[the villain] challenges you')
    expect(facts('automaton_herald').join(' ')).not.toContain('{')
  })

  it('names the villains it comes up for, or says every villain', () => {
    expect(facts('shrine')).toContain('Comes up for: every villain')
    expect(facts('warmachine_workshop')).toContain('Comes up for: Dr Warmachine')
    expect(facts('drake_herald')).toContain('Comes up for: Naeruhn')
  })

  it('says where it can happen', () => {
    expect(facts('shrine')).toContain('Only where there is: road')
    expect(facts('automaton_herald')).toContain('Never where there is: underground')
  })

  it('lists each choice with what it needs', () => {
    expect(facts('shrine')).toContain('Choice: Pray and leave an offering')
    expect(facts('shrine')).toContain('Choice: Bless the shrine (needs Faith 5)')
  })

  it('says when an event only comes up after an earlier one', () => {
    const later = STORY.events.find((each) => each.requires !== undefined)!
    expect(facts(later.id).some((fact) => fact.startsWith('Only after an earlier stop that'))).toBe(true)
  })

  it('describes a shared choice and the scenes it shows up in', () => {
    const leave = sharedChoiceEntry(STORY.rules.find((rule) => rule.id === 'leave_it')!)
    expect(leave.name).toBe('Leave it be')
    expect(leave.facts).toContain('Shows up in scenes with: discovery')
    const pray = sharedChoiceEntry(STORY.rules.find((rule) => rule.id === 'pray_here')!)
    expect(pray.facts).toContain('Needs Faith 5')
  })
})
