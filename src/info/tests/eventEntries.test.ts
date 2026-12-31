import { describe, expect, it } from 'vitest'
import { STORY } from '../../quests/story/library'
import { eventEntry, eventGroups, sharedChoiceEntry } from '../eventEntries'

const event = (id: string) => STORY.events.find((each) => each.id === id)!
const facts = (id: string) => eventEntry(event(id)).facts

describe('event entries', () => {
  const eventCards = () => eventGroups().flatMap((group) => group.entries.filter((entry) => entry.id.startsWith('event-')))

  it('lists every quest scene once: look-alike twins (same twin group) share one entry', () => {
    const scenes = new Set(STORY.events.map((each) => each.twin ?? each.id))
    expect(eventCards()).toHaveLength(scenes.size)
    // Every event shows up: by its own entry id, or by its id in brackets on its twin's entry.
    const shown = eventCards().map((entry) => `${entry.id} ${entry.facts.join(' ')}`).join('\n')
    for (const each of STORY.events) expect(shown.includes(`event-${each.id}`) || shown.includes(`(${each.id})`), each.id).toBe(true)
  })

  it('never lists two entries with the same name', () => {
    const names = eventCards().map((entry) => entry.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('shows both versions of a twin scene, each with its own outcomes', () => {
    const shrine = eventCards().filter((entry) => entry.name === 'Wayside shrine')
    expect(shrine).toHaveLength(1)
    const text = shrine[0].facts.join('\n')
    expect(text).toContain('2 versions that look the same')
    expect(text).toContain('Version 1 of 2')
    expect(text).toContain('Version 2 of 2')
    // The good shrine heals; the dark one makes the boss stronger.
    expect(text).toContain('Choice: Pray and leave an offering: everyone heals 15 HP')
    expect(text).toContain('Choice: Pray and leave an offering: the boss has +10% HP')
  })

  it('knows every effect and check the events use (none shows as unknown)', () => {
    const text = eventGroups().flatMap((group) => group.entries.flatMap((entry) => entry.facts)).join('\n')
    expect(text).not.toContain('an effect "')
    expect(text).not.toMatch(/hidden check/)
  })

  it('says what a shared choice does', () => {
    const leave = sharedChoiceEntry(STORY.rules.find((rule) => rule.id === 'leave_it')!)
    expect(leave.facts).toContain('Does: no effect')
  })

  it('says what each choice does, in plain words', () => {
    expect(facts('shrine')).toContain('Choice: Bless the shrine (needs Faith 5): everyone heals 10 HP; the party starts the next battle shielded (half damage on the first enemy turn)')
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
    expect(facts('shrine').some((fact) => fact.startsWith('Choice: Pray and leave an offering:'))).toBe(true)
    expect(facts('shrine').some((fact) => fact.startsWith('Choice: Bless the shrine (needs Faith 5):'))).toBe(true)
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

  it('lists the expedition events in their own group, with what a site could hold and which resource a haul is for', () => {
    const group = eventGroups().find((each) => each.title === 'Expeditions')!
    expect(group.entries.map((entry) => entry.id)).toContain('event-expedition_cave')
    expect(facts('expedition_flooded_crypt')).toContain('Comes up for: expeditions only')
    expect(facts('expedition_flooded_crypt')).toContain('A site: what is inside is rolled in secret: ghosts (3 in 4), empty (1 in 4)')
    expect(facts('expedition_flooded_crypt')).toContain('Likelier on expeditions for: Reverence, Medicine')
    expect(facts('haul_copper_seam')).toContain('The haul event at the last stop of a trip for: Copper')
    expect(facts('expedition_cave')).toContain('Choice: Go in ready (needs the site scouted): a fight with what is inside the site, the enemies losing their first turn (winning raises the haul by the site’s bonus; nobody inside: the bonus at once)')
  })
})
