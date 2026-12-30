/**
 * Small battles and units for the battle screen's tests, so each test only
 * says what's different. Only test files use this.
 */
import type { PendingParry } from '../../../battle/attacks/parry'
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'

/** A plain adventurer standing at 0,0 who hasn't moved or acted. */
export const testUnit = (overrides: Partial<BattleUnit> = {}): BattleUnit => {
  return {
    id: 'a1',
    side: 'party',
    name: 'Bo',
    kind: 'adventurer',
    tile: { x: 0, y: 0 },
    hp: 20,
    maxHp: 20,
    mp: 0,
    maxMp: 0,
    divinity: 0,
    maxDivinity: 0,
    attack: 3,
    spellPower: 0,
    miraclePower: 0,
    defense: 1,
    resistance: 1,
    agility: 0,
    attackKind: 'physical',
    attackRange: 1,
    minAttackRange: 1,
    arcs: false,
    noDodge: false,
    ammo: null,
    barrierTurns: 0,
    hasteTurns: 0,
    ability: null,
    weapon: null,
    moveRange: 3,
    spells: [],
    canParry: false,
    counterAttack: false,
    cantMoveAndShoot: false,
    moved: false,
    acted: false,
    movedFrom: null,
    ai: null,
    ...overrides,
  }
}

/** An enemy, like testUnit but on the other side. */
export const testEnemy = (overrides: Partial<BattleUnit> = {}): BattleUnit => {
  return testUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', kind: 'skeleton', ...overrides })
}

/** An open 8 by 6 battle with these units, still being fought, with plenty of supplies. */
export const testBattle = (units: BattleUnit[], overrides: Partial<Battle> = {}): Battle => {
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
    supplies: { gunpowder: 999, arrows: 999, reverence: 999, crystals: 999, food: 0, medicine: 0 },
    ...overrides,
  }
}

/** The parry arrow game waiting on enemy e1's swing at a1, with no arrows and nobody left to act. */
export const testParry = (overrides: Partial<PendingParry> = {}): PendingParry => {
  return { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false, ...overrides }
}
