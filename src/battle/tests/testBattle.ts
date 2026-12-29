/**
 * A small battle for tests: an open 8 by 6 map with the units a test gives.
 * Only test files use this.
 */
import type { Battle } from '../battleState'
import type { BattleUnit } from '../units'

export const makeTestBattle = (units: BattleUnit[], overrides: Partial<Battle> = {}): Battle => {
  return {
    map: { cols: 8, rows: 6, walls: [], lakes: [], forests: [] },
    units,
    turn: 1,
    result: 'fighting',
    start: [],
    enemyPhasesDone: 0,
    parry: null,
    log: [],
    scenes: [],
    nextSceneId: 1,
    ice: [],
    // Plenty of everything, so a test only thinks about supplies when it wants to.
    supplies: { gunpowder: 999, arrows: 999, reverence: 999, crystals: 999, food: 0, medicine: 0 },
    ...overrides,
  }
}
