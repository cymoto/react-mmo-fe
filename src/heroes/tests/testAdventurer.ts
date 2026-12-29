/**
 * A plain level 1 adventurer for tests, so each test only has to say what's different.
 * Only test files use this.
 */
import type { Adventurer } from '../adventurers'
import { DEFAULT_HERO_LOOK } from '../heroLook'

export const makeTestAdventurer = (overrides: Partial<Adventurer> = {}): Adventurer => {
  const stats = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
  return {
    id: 'a1',
    name: 'Test',
    level: 1,
    experience: 0,
    skillPoints: 0,
    attributePoints: 0,
    stats,
    // Unless a test says otherwise, the adventurer started with the stats they have now.
    startingStats: overrides.stats ?? stats,
    gear: { weapon: null, armor: null },
    deity: null,
    blessingsBought: 0,
    spells: [],
    look: DEFAULT_HERO_LOOK,
    items: {},
    ...overrides,
  }
}
