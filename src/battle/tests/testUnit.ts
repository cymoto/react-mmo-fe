/**
 * A plain battle unit for tests, so each test only has to say what's different.
 * Only test files use this.
 */
import type { BattleUnit } from '../units'

export const makeTestUnit = (overrides: Partial<BattleUnit> = {}): BattleUnit => {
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

/** A test hero on the party's side, named after its id, standing at x, y. `more` changes anything else. */
export const makeHeroAt = (id: string, x: number, y: number, more: Partial<BattleUnit> = {}): BattleUnit => {
  return makeTestUnit({ id, name: id, tile: { x, y }, ...more })
}

/** A test enemy, named after its id, standing at x, y. `more` changes anything else. */
export const makeEnemyAt = (id: string, x: number, y: number, more: Partial<BattleUnit> = {}): BattleUnit => {
  return makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, ...more })
}
