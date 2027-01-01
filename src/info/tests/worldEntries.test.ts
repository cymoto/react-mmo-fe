/**
 * The Info tab's sections about the world outside battle: village buildings, items, the Quest
 * board, expeditions, gear tiers and amulets, and the unique heroes. Their words come from the
 * config files and the quest data, so these tests pin a few numbers the config gives today.
 */
import { describe, expect, it } from 'vitest'
import { BUILDING_KINDS } from '../../map/resources'
import { ITEM_IDS } from '../../items/items'
import { UNIQUE_HERO_IDS } from '../../config/uniqueHeroes'
import { buildingEntries, buildingEntry } from '../buildingEntries'
import { expeditionEntries } from '../expeditionEntries'
import { gearTierEntries } from '../gearTierEntries'
import { itemEntries, itemEntry } from '../itemEntries'
import { questEntries } from '../questEntries'
import { uniqueHeroEntries, uniqueHeroEntry } from '../uniqueHeroEntries'
import type { InfoEntry } from '../infoEntry'

/** The entry with this id, from a list. */
const byId = (entries: InfoEntry[], id: string): InfoEntry => entries.find((entry) => entry.id === id)!

describe('village buildings', () => {
  it('has one entry for every kind of building', () => {
    expect(buildingEntries()).toHaveLength(BUILDING_KINDS.length)
  })

  it('says what a maker makes and how its price grows', () => {
    expect(buildingEntry('farm').facts).toEqual([
      'Makes 0.1 food a second',
      'Food goes with scouting parties, and aid quests carry it to a kingdom in need',
      'Price: 5 silver for the first in a village, then 15% more for each one after',
    ])
  })

  it('says a garrison is one per village and levels up instead', () => {
    const facts = buildingEntry('garrison').facts
    expect(facts).toContain('Price: 10 silver, one per village')
    expect(facts).toContain('Each level keeps only 80% of the chance of raids on the village and its road')
  })

  it('says stables double in price and speed convoys up', () => {
    const facts = buildingEntry('stable').facts
    expect(facts[0]).toBe('Each one makes the village’s convoys 10% faster, never under 10 minutes on the road')
    expect(facts[1]).toContain('then twice the last')
  })
})

describe('items', () => {
  it('lists every item in the Bazaar’s order', () => {
    expect(itemEntries().map((entry) => entry.name)).toEqual(ITEM_IDS.map((id) => itemEntry(id).name))
  })

  it('gives an item’s price with the supply it also takes', () => {
    expect(itemEntry('potion').facts).toContain('Price: 1 gold')
    expect(itemEntry('holyWater').facts).toContain('Price: 1 gold and 10 reverence')
  })
})

describe('the Quest board', () => {
  it('covers usual quests, towns, camps, aid quests and giving up', () => {
    expect(questEntries().map((entry) => entry.name)).toEqual(['Usual quests', 'Unlocking towns', 'Bandit camps', 'Aid quests', 'Giving up'])
  })

  it('says each locked town opens by the quest that names it', () => {
    expect(byId(questEntries(), 'quest-towns').facts.join(' ')).toContain('Each locked town has a usual quest on the board that names it')
  })

  it('gives the party size and what your own character does', () => {
    expect(byId(questEntries(), 'quest-usual').facts[1]).toBe(
      'Up to 8 heroes you pick go, and your own character always goes on top of them. If your character falls, or everyone does, the quest fails and pays nothing',
    )
  })
})

describe('expeditions', () => {
  it('says your own character goes only when picked', () => {
    expect(byId(expeditionEntries(), 'expedition-board').facts.join(' ')).toContain('Your own character goes only if you pick them')
  })

  it('gives each risk’s haul and challenge rating from expeditions.json', () => {
    expect(byId(expeditionEntries(), 'expedition-risk').facts[0]).toBe(
      'Each card rolls one risk. Low: 1x the haul, enemies at challenge rating 1; Medium: 1.5x the haul, enemies at challenge rating 2; High: 2x the haul, enemies at challenge rating 3',
    )
  })

  it('lists what a site can hold, spiders too, with its haul bonus', () => {
    const facts = byId(expeditionEntries(), 'expedition-sites').facts.join(' ')
    expect(facts).toContain('the giant spiders +25%')
    expect(facts).toContain('an empty site (just going in) +10%')
  })
})

describe('gear tiers and amulets', () => {
  it('counts the tiers and the amulet points from the config', () => {
    const [tiers, amulets] = gearTierEntries()
    expect(tiers.facts[0]).toContain('Each also comes in 18 better tiers, the same as money’s, up to Red diamond (all but the Wooden club)')
    expect(amulets.facts[1]).toContain('1 for Copper, 1 more each tier up, 19 for Red diamond')
  })
})

describe('unique heroes', () => {
  it('has an entry for every unique hero', () => {
    expect(uniqueHeroEntries().map((entry) => entry.id)).toEqual(UNIQUE_HERO_IDS.map((id) => `unique-${id}`))
  })

  it('names the quest that makes them join, their stats with HP, and their kit', () => {
    const facts = uniqueHeroEntry('penelope').facts
    expect(facts[0]).toBe('Joins after their quest: The maid of Ashworth House')
    expect(facts[1]).toMatch(/^At level 1: STR 8 · INT 3 · AGI 2 · WIS 3 · FAI 3 · TOU 7 · HP \d+$/)
    expect(facts.some((fact) => fact.startsWith('Bodyguard: '))).toBe(true)
  })

  it('gives Vairess her Fae talents and her lower HP', () => {
    const facts = uniqueHeroEntry('vairess').facts
    expect(facts[1]).toContain('HP 16')
    expect(facts).toContain('Blink: once every 8 turns.')
  })
})
