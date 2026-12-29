/**
 * Structures: things on the battle map that have HP but aren't people.
 * - the convoy's 7 carts in an ambush (lose them all and the battle is lost),
 * - the two gate doors in a village's wall (enemies break them to get in).
 *
 * A structure is a battle unit on the party's side, so the enemies treat it
 * as something of yours to attack, and every rule about hits, damage, HP
 * bars and fight scenes works for it as it is. What makes it different:
 * - it never acts: it's always "done" (acted), so it never holds up your turn,
 *   can't be picked, and the enemies skip it (it's not on their side anyway);
 * - nobody can walk through it, not even your own troops (an ally can usually be walked past);
 * - your attacks and miracles can't be used on it (it's yours, and it's not alive);
 * - it never dodges, has no attack, and doesn't move.
 * A broken door (0 HP) is just open ground: fallen units don't take up their tile.
 */
import { CART_DEFENSE, CART_HP, DOOR_DEFENSE, DOOR_HP } from '../../config/fights'
import type { Tile } from '../grid'
import type { BattleUnit, StructureKind } from '../units'

/** What each structure is called and how tough it is. */
const STRUCTURES: Record<StructureKind, { name: string; hp: number; defense: number }> = {
  cart: { name: 'Convoy cart', hp: CART_HP, defense: CART_DEFENSE },
  door: { name: 'Gate door', hp: DOOR_HP, defense: DOOR_DEFENSE },
}

/** True for a cart or a door. */
export const isStructure = (unit: BattleUnit): boolean => {
  return Boolean(unit.structure)
}

/** True for one of the convoy's carts. */
export const isCart = (unit: BattleUnit): boolean => {
  return unit.structure === 'cart'
}

/** True for a gate door. */
export const isDoor = (unit: BattleUnit): boolean => {
  return unit.structure === 'door'
}

/**
 * True if `standing` stops `walker` walking through its tile: anyone from the
 * other side, and any structure (even your own door). Allies can be walked past,
 * and a walker that slips past people (see slipsPastPeople) walks past everyone but a structure.
 */
export const blocksWalkingFor = (standing: BattleUnit, walker: BattleUnit): boolean => {
  if (isStructure(standing)) return true
  return standing.side !== walker.side && !slipsPastPeople(walker)
}

/**
 * True for a unit that can walk through tiles where other people stand (the chaos siren flies over them).
 * It still can't stop on one: the walking rules drop paths that end on someone (see moveTargets in battleState.ts).
 */
const slipsPastPeople = (walker: BattleUnit): boolean => {
  return walker.passesThroughUnits === true
}

/**
 * A cart or door on a tile, at full HP. `number` is added to its name
 * ("Gate door 1", "Convoy cart 3") so the log can tell them apart.
 */
export const structureUnit = (kind: StructureKind, id: string, tile: Tile, number?: number): BattleUnit => {
  const { name, hp, defense } = STRUCTURES[kind]
  return {
    ...neverFights(),
    id,
    side: 'party',
    name: number === undefined ? name : `${name} ${number}`,
    kind,
    structure: kind,
    tile,
    hp,
    maxHp: hp,
    defense,
  }
}

/**
 * Everything about a structure that isn't its name, HP or defense: no MP, Divinity,
 * attack, spells or walking, it never dodges, and it's always done for the turn.
 */
const neverFights = (): Omit<BattleUnit, 'id' | 'side' | 'name' | 'kind' | 'structure' | 'tile' | 'hp' | 'maxHp' | 'defense'> => {
  return {
    mp: 0,
    maxMp: 0,
    divinity: 0,
    maxDivinity: 0,
    attack: 0,
    spellPower: 0,
    miraclePower: 0,
    resistance: 0,
    agility: 0,
    attackKind: 'physical',
    attackRange: 0,
    minAttackRange: 1,
    arcs: false,
    noDodge: true,
    barrierTurns: 0,
    hasteTurns: 0,
    ammo: null,
    moveRange: 0,
    spells: [],
    canParry: false,
    counterAttack: false,
    cantMoveAndShoot: false,
    // Always done: it never takes a turn.
    moved: true,
    acted: true,
    movedFrom: null,
    weapon: null,
    ability: null,
    ai: null,
    outfit: null,
  }
}

/** What the log says when a structure loses its last HP: "Gate door 1 is broken down." */
export const destroyedLine = (unit: BattleUnit): string => {
  return unit.structure === 'door' ? `${unit.name} is broken down.` : `The ${unit.name.toLowerCase()} is destroyed!`
}
