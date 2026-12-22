/**
 * Small helpers for the AI tests: a party member and an enemy with a brain.
 * Only test files use this.
 */
import type { Battle } from '../../battleState'
import { makeTestUnit } from '../../tests/testUnit'
import type { BattleUnit } from '../../units'
import { startingBrain } from '../brain'
import { decideTurn } from '../decideTurn'
import type { AiTag } from '../tags'

/** A party unit (a human player's adventurer) standing on a tile. */
export function makePlayer(id: string, x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit {
  return makeTestUnit({ id, name: id, side: 'party', tile: { x, y }, ...overrides })
}

/** An enemy with the given AI tags, standing on a tile. */
export function makeEnemy(id: string, x: number, y: number, tags: AiTag[], overrides: Partial<BattleUnit> = {}): BattleUnit {
  return makeTestUnit({ id, name: id, side: 'enemy', kind: 'skeleton', tile: { x, y }, ai: startingBrain(tags), ...overrides })
}

/**
 * Plays one enemy's turn the simple way, for tests that look at several
 * turns in a row: the enemy walks where its AI says and remembers its mode.
 * (No hits land; the real enemy turn is in enemyPhase.ts.)
 */
export function playEnemyTurn(battle: Battle, enemyId: string): Battle {
  const plan = decideTurn(battle, enemyId)
  const units = battle.units.map((unit) => (unit.id === enemyId ? { ...unit, tile: plan.moveTo, ai: unit.ai && { ...unit.ai, mode: plan.mode } } : unit))
  return { ...battle, units }
}

/** Moves a unit to a tile, as if it walked there on its own turn. */
export function moveUnit(battle: Battle, unitId: string, x: number, y: number): Battle {
  return { ...battle, units: battle.units.map((unit) => (unit.id === unitId ? { ...unit, tile: { x, y } } : unit)) }
}
