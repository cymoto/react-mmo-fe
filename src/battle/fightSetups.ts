/**
 * PLACEHOLDER: replaced by the battle worker's version at merge.
 *
 * Setting up the battles garrison troops fight: an ambushed convoy, and a
 * village under attack. This stand-in only has the agreed shape, so the
 * rules around it (map/fightBattles.ts) can be built and tested: it puts the
 * troops on the left of an open map and a few skeletons on the right.
 * The real version draws the convoy cart, the walls and the gate.
 */
import type { TroopCounts } from '../config/troops'
import { TROOP_KINDS } from '../config/troops'
import type { SeededDice } from '../core/random'
import type { Battle } from './battleState'
import { MAP_COLS, MAP_ROWS } from './terrain'
import { enemyUnit, type BattleUnit } from './units'

export interface FightSetup {
  troops: TroopCounts
  garrisonLevel: number
  strength: number
  dice: SeededDice
}

/** An ambushed convoy's battle (placeholder). */
export function createAmbushBattle(setup: FightSetup): Battle {
  return placeholderBattle(setup)
}

/** A village defense's battle (placeholder). */
export function createDefenseBattle(setup: FightSetup): Battle {
  return placeholderBattle(setup)
}

/** The troops still standing (hp above 0), counted by kind from their ids ("troop-guard-2" is a guard). */
export function survivingTroops(battle: Battle): TroopCounts {
  const counts: TroopCounts = { rifleman: 0, guard: 0, mortarman: 0, priest: 0 }
  for (const unit of battle.units) {
    const kind = TROOP_KINDS.find((each) => unit.id.startsWith(`troop-${each}-`))
    if (kind && unit.side === 'party' && unit.hp > 0) counts[kind]++
  }
  return counts
}

/** The troops in a column on the left, and one skeleton per point of strength on the right. */
function placeholderBattle(setup: FightSetup): Battle {
  const troops = TROOP_KINDS.flatMap((kind) => Array.from({ length: setup.troops[kind] }, (_, index) => troopUnit(kind, index + 1)))
  const placed = troops.map((unit, index) => ({ ...unit, tile: { x: Math.floor(index / MAP_ROWS), y: index % MAP_ROWS } }))
  const enemies = Array.from({ length: Math.ceil(setup.strength) }, (_, index) =>
    enemyUnit('skeleton', `e${index + 1}`, { x: MAP_COLS - 1 - Math.floor(index / MAP_ROWS), y: index % MAP_ROWS }),
  )
  return {
    map: { cols: MAP_COLS, rows: MAP_ROWS, walls: [], lakes: [], forests: [] },
    units: [...placed, ...enemies],
    turn: 1,
    result: 'fighting',
    start: [],
    enemyPhasesDone: 0,
    parry: null,
    log: ['Turn 1.'],
    supplies: { gunpowder: 99, arrows: 99, reverence: 99, crystals: 99 },
    scenes: [],
    nextSceneId: 1,
    ice: [],
  }
}

/** A plain troop unit with the agreed id, like "troop-guard-2". */
function troopUnit(kind: string, number: number): BattleUnit {
  return {
    id: `troop-${kind}-${number}`,
    side: 'party',
    name: `${kind} ${number}`,
    kind,
    tile: { x: 0, y: 0 },
    hp: 15,
    maxHp: 15,
    mp: 0,
    maxMp: 0,
    divinity: 0,
    maxDivinity: 0,
    attack: 4,
    spellPower: 0,
    miraclePower: 0,
    defense: 1,
    resistance: 1,
    agility: 1,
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
    cantMoveAndShoot: false,
    moved: false,
    acted: false,
    movedFrom: null,
    ai: null,
  }
}
