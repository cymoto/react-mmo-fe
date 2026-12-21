/**
 * Small helpers for the AI tests: a party member and an enemy with a brain.
 * Only test files use this.
 */
import { makeTestUnit } from '../battle/testUnit'
import type { BattleUnit } from '../battle/units'
import { startingBrain } from './brain'
import type { AiTag } from './tags'

/** A party unit (a human player's adventurer) standing on a tile. */
export function makePlayer(id: string, x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit {
  return makeTestUnit({ id, name: id, side: 'party', tile: { x, y }, ...overrides })
}

/** An enemy with the given AI tags, standing on a tile. */
export function makeEnemy(id: string, x: number, y: number, tags: AiTag[], overrides: Partial<BattleUnit> = {}): BattleUnit {
  return makeTestUnit({ id, name: id, side: 'enemy', kind: 'skeleton', tile: { x, y }, ai: startingBrain(tags), ...overrides })
}
