/**
 * A plain battle unit for tests, so each test only has to say what's different.
 * Only test files use this.
 */
import type { BattleUnit } from '../units'

export function makeTestUnit(overrides: Partial<BattleUnit> = {}): BattleUnit {
  return {
    id: 'a1',
    side: 'party',
    name: 'Test',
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
    spareWeapon: null,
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
