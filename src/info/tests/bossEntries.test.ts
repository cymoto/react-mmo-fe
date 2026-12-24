import { describe, expect, it } from 'vitest'
import { BOSS_BASE_HP, BOSS_HP_PER_ADVENTURER, BOSSES, ENEMIES } from '../../config/enemies'
import { AI_ARCHETYPES, archetypeName } from '../../config/aiArchetypes'
import { bossEntries, bossEntry } from '../bossEntries'

describe('boss entries', () => {
  it('lists every villain in BOSSES, so a new boss shows up by itself', () => {
    expect(bossEntries().map((entry) => entry.id)).toEqual(Object.keys(BOSSES))
  })

  it('names the boss with a capital first letter', () => {
    expect(bossEntry('the Grave Admiral').name).toBe('The Grave Admiral')
  })

  it('gives its HP for the party size and its fighting numbers from its stat block', () => {
    const facts = bossEntry('the Bone Abbot').facts
    const abbot = BOSSES['the Bone Abbot']
    expect(facts).toContain(
      `At CR 1: HP ${BOSS_BASE_HP} + ${BOSS_HP_PER_ADVENTURER} per adventurer · Attack ${abbot.attack} · Defense ${abbot.defense} · Resistance ${abbot.resistance}`,
    )
  })

  it('fills in what its stat block leaves out from a plain skeleton, like the game does', () => {
    // The Bone Abbot's line doesn't set agility or move, so it has a skeleton's.
    const movement = bossEntry('the Bone Abbot').facts.find((fact) => fact.startsWith('Moves '))
    expect(movement).toContain(`Moves ${ENEMIES.skeleton.move} · Range 1 · Agility ${ENEMIES.skeleton.agility}`)
  })

  it('shows magic attack for a boss whose hits are magic', () => {
    expect(bossEntry('Lady Marrow').facts[0]).toContain(`Magic attack ${BOSSES['Lady Marrow'].spellPower}`)
  })

  it('says what its ability does', () => {
    expect(bossEntry('Naeruhn').facts.some((fact) => fact.startsWith('Ability: Flame breath'))).toBe(true)
  })

  it('names its AI archetype and what that archetype does', () => {
    expect(bossEntry('Dr Warmachine').facts).toContain(`AI: ${archetypeName('charger')}. ${AI_ARCHETYPES.charger.description}`)
  })

  it('says every boss hits back after a melee hit', () => {
    for (const entry of bossEntries()) expect(entry.facts).toContain('Counter attacks: hits back after a hero’s melee hit')
  })

  it('lists the minions its quests bring, by name, each once', () => {
    const brings = bossEntry('Dr Warmachine').facts.find((fact) => fact.startsWith('Brings: '))
    expect(brings).toBe('Brings: Automaton, Automaton archer, Automaton rifleman, Automaton mortarman')
  })

  it('lists the event families and tags its quests use', () => {
    const facts = bossEntry('Naeruhn').facts
    expect(facts).toContain('Quest events with: skeletons, golems, drakes')
    expect(facts).toContain('Quest tags: dragon')
  })
})
