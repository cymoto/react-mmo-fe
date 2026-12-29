/**
 * A story context for tests: a party of test adventurers on a fresh quest run.
 * Only test files use this.
 */
import type { Adventurer } from '../../../heroes/adventurers'
import { SeededDice } from '../../../core/random'
import { maxHp } from '../../../heroes/stats'
import { emptySupplies } from '../../../map/resources'
import { emptyNextFight, type StoryContext } from '../context'

export const makeTestContext = (party: Adventurer[], seed = 1): StoryContext => {
  const hp: Record<string, number> = {}
  for (const adventurer of party) hp[adventurer.id] = maxHp(adventurer.stats, adventurer.level)
  return {
    run: {
      party: party.map((a) => a.id),
      hp,
      statBonus: {},
      tags: [],
      nextFight: emptyNextFight(),
      supplies: emptySupplies(),
      reward: { copper: 1000, experience: 40 },
    },
    roster: party,
    dice: new SeededDice(seed),
    lines: [],
    words: { place: 'Ashmoor', villain: 'the Bone Abbot' },
  }
}
