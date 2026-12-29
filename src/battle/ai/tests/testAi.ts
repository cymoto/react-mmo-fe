/**
 * Small helpers for the AI tests: a party member, an enemy with a brain,
 * test maps, and playing a turn. Only test files use this.
 */
import type { Battle } from '../../battleState'
import type { BattleMap, Tile } from '../../grid'
import { makeTestUnit } from '../../tests/testUnit'
import type { BattleUnit } from '../../units'
import { startingBrain } from '../brain'
import { decideTurn } from '../decideTurn'
import type { AiTag } from '../tags'

/** An 8 by 6 map (the size makeTestBattle uses) with the given mountains and lakes. */
export const testMap = (walls: Tile[] = [], lakes: Tile[] = []): BattleMap => {
  return { cols: 8, rows: 6, walls, lakes, forests: [] }
}

/**
 * Mountains down column 3, open only on the rows in `gaps`. The left and
 * right halves of the map then meet only through those gaps: the usual
 * test for chokepoints.
 */
export const mountainLine = (gaps: number[]): Tile[] => {
  return [0, 1, 2, 3, 4, 5].filter((y) => !gaps.includes(y)).map((y) => ({ x: 3, y }))
}

/** A test map split by a line of mountains down column 3 (see mountainLine). */
export const mapWithGaps = (gaps: number[]): BattleMap => {
  return testMap(mountainLine(gaps))
}

/** A party unit (a human player's adventurer) standing on a tile. */
export const makePlayer = (id: string, x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit => {
  return makeTestUnit({ id, name: id, side: 'party', tile: { x, y }, ...overrides })
}

/** An enemy with the given AI tags, standing on a tile. */
export const makeEnemy = (id: string, x: number, y: number, tags: AiTag[], overrides: Partial<BattleUnit> = {}): BattleUnit => {
  return makeTestUnit({ id, name: id, side: 'enemy', kind: 'skeleton', tile: { x, y }, ai: startingBrain(tags), ...overrides })
}

/**
 * Plays one enemy's turn the simple way, for tests that look at several
 * turns in a row: the enemy walks where its AI says and remembers its mode.
 * (No hits land; the real enemy turn is in enemyPhase.ts.)
 */
export const playEnemyTurn = (battle: Battle, enemyId: string): Battle => {
  const plan = decideTurn(battle, enemyId)
  const units = battle.units.map((unit) => (unit.id === enemyId ? { ...unit, tile: plan.moveTo, ai: unit.ai && { ...unit.ai, mode: plan.mode } } : unit))
  return { ...battle, units }
}

/** Moves a unit to a tile, as if it walked there on its own turn. */
export const moveUnit = (battle: Battle, unitId: string, x: number, y: number): Battle => {
  return { ...battle, units: battle.units.map((unit) => (unit.id === unitId ? { ...unit, tile: { x, y } } : unit)) }
}
