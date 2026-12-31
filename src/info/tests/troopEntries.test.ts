import { describe, expect, it } from 'vitest'
import { TROOP_LEVEL_BONUS } from '../../config/troopStats'
import { troopEntry, troopEntryId, troopNumbersText } from '../troopEntries'

/** Reads one number out of a troop's numbers line, like the 30 in "HP 30 · Attack 8". */
const numberIn = (text: string, label: string): number => {
  const match = text.match(new RegExp(`${label} (\\d+)`))
  if (!match) throw new Error(`no ${label} in "${text}"`)
  return Number(match[1])
}

describe('troop entries', () => {
  it('gives each troop an id that never clashes with an enemy kind', () => {
    expect(troopEntryId('mortarman')).toBe('troop-mortarman')
  })

  it('names the troop and puts its hire price and upkeep last', () => {
    const rifleman = troopEntry('rifleman')
    expect(rifleman.name).toBe('Rifleman')
    expect(rifleman.facts.at(-1)).toBe('Hire for 1 silver 50 bronze, then 5 copper a day')
  })

  it('says the pirate mercenary wears its pirate garb and carries the great hammer', () => {
    const pirate = troopEntry('pirate')
    expect(pirate.name).toBe('Pirate mercenary')
    expect(pirate.facts[0]).toBe('Wears Pirate’s garb and carries a Great hammer')
  })

  it('shows a mortar’s range from its closest to its furthest', () => {
    expect(troopNumbersText('mortarman', 1)).toMatch(/Range \d+-\d+$/)
    expect(troopNumbersText('rifleman', 1)).toMatch(/Range \d+$/)
  })

  it('shows Divinity, and the miracles known, only for the troop that knows miracles', () => {
    expect(troopNumbersText('priest', 1)).toContain('Divinity')
    expect(troopNumbersText('guard', 1)).not.toContain('Divinity')
    expect(troopEntry('priest').facts).toContain('Knows Heal, Barrier')
    expect(troopEntry('guard').facts.some((fact) => fact.startsWith('Knows '))).toBe(false)
  })

  it('makes the numbers grow with the garrison level, by the level bonus', () => {
    const levelOne = troopNumbersText('guard', 1)
    const levelThree = troopNumbersText('guard', 3)
    expect(numberIn(levelThree, 'HP') - numberIn(levelOne, 'HP')).toBe(2 * TROOP_LEVEL_BONUS.hp)
    expect(numberIn(levelThree, 'Attack') - numberIn(levelOne, 'Attack')).toBe(2 * TROOP_LEVEL_BONUS.attack)
    expect(numberIn(levelThree, 'Defense') - numberIn(levelOne, 'Defense')).toBe(2 * TROOP_LEVEL_BONUS.defense)
  })
})
