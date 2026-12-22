/**
 * The words the battle screen shows, worked out as plain text so they can
 * be tested: the "what to do now" line, what happened to each unit on a
 * fight card, each adventurer's HP/MP/Divinity, and the enemies' turn order.
 */
import { hasBarrier } from '../../battle/barrier'
import { findUnit, type Battle } from '../../battle/battleState'
import { enemyTurnOrder } from '../../battle/enemyPhase'
import { currentMoveRange } from '../../battle/haste'
import type { SceneResult } from '../../battle/scenes'
import { isAimed, SPELLS, type SpellId } from '../../battle/spells'
import { supplyCost } from '../../battle/supplies'
import type { BattleUnit } from '../../battle/units'
import { gearInfo } from '../../gear/gear'
import { RESOURCE_LABELS } from '../../map/resources'
import type { Mode, Move } from './battleModes'

/** The parts of the controls the status line looks at. */
export interface StatusInput {
  mode: Mode
  selected: BattleUnit | undefined
  /** The gold arrow, tile by tile, starting with the tile the adventurer stands on. */
  arrow: unknown[]
}

/** One line telling the player what they can do right now. */
export function statusLine(battle: Battle, controls: StatusInput): string {
  if (battle.result === 'won') return 'Victory!'
  if (battle.result === 'lost') return 'Defeat.'
  if (battle.parry) return 'Parry! Press the arrows in order (arrow keys or WASD) before the bar runs out.'
  const { mode, selected } = controls
  if (mode.kind === 'moving' && selected) {
    // The arrow starts on the adventurer's own tile, so one tile of it isn't a step.
    return `${selected.name}: ${controls.arrow.length - 1} of ${currentMoveRange(selected)} moves. Click a blue tile to walk there.`
  }
  if (mode.kind === 'walking') return `${selected?.name ?? 'The adventurer'} is on the way.`
  if (mode.kind === 'acting' && selected) return `${selected.name}: attack a red enemy, pick a spell, or wait.`
  if (mode.kind === 'targeting' && selected && mode.move !== 'attack' && isAimed(mode.move)) {
    return `${selected.name}: click an orange tile to aim ${SPELLS[mode.move].name}. Red shows what it will hit.`
  }
  if (mode.kind === 'targeting' && selected) {
    const what = mode.move === 'attack' ? 'attack' : `cast ${SPELLS[mode.move].name} on`
    return `${selected.name}: click who to ${what}.`
  }
  return 'Click an adventurer to move them, then act. Grey ones have acted this turn.'
}

/** What happened to one unit on a fight card, short enough to sit under its picture: "-5", "+8", "Dodged". */
export function resultText(result: SceneResult): string {
  switch (result.change) {
    case 'hit':
      return `-${result.amount}`
    case 'heal':
      return `+${result.amount}`
    case 'mp':
      return `-${result.amount} MP`
    case 'shield':
      return 'Barrier'
    case 'haste':
      return 'Haste'
    default:
      return 'Dodged'
  }
}

/** "HP 12 / 20 · MP 3 / 6 · Divinity 4 / 4": MP and Divinity only for those who have any. */
export function poolsText(unit: BattleUnit): string {
  const parts = [`HP ${unit.hp} / ${unit.maxHp}`]
  if (unit.maxMp > 0) parts.push(`MP ${unit.mp} / ${unit.maxMp}`)
  if (unit.maxDivinity > 0) parts.push(`Divinity ${unit.divinity} / ${unit.maxDivinity}`)
  return parts.join(' · ')
}

/** "1. Skeleton, 2. Skeleton archer, 3. The Bone Abbot": the living enemies in the order they act, matching the numbers on the board. */
export function enemyTurnOrderText(battle: Battle): string {
  return enemyTurnOrder(battle)
    .map((id, index) => `${index + 1}. ${findUnit(battle, id)!.name}`)
    .join(', ')
}

/** The hover text over a unit on the board: "Bo: 12 / 20 HP", plus how long a Barrier lasts if one is up. */
export function unitTitle(unit: BattleUnit): string {
  const barrier = hasBarrier(unit) ? `, Barrier for ${unit.barrierTurns} more turns` : ''
  return `${unit.name}: ${unit.hp} / ${unit.maxHp} HP${barrier}`
}

/** "Needs 1 arrows" when the party's supplies don't cover the move (shown when hovering its greyed-out button), else undefined. */
export function supplyShortNote(battle: Battle, unit: BattleUnit, move: Move): string | undefined {
  const cost = supplyCost(unit, move)
  if (!cost || battle.supplies[cost.kind] >= cost.amount) return undefined
  return `Needs ${cost.amount} ${RESOURCE_LABELS[cost.kind].toLowerCase()}`
}

/** A spell's menu button: "Fireball (3 MP)" or "Heal (2 Divinity)". */
export function spellButtonLabel(spell: SpellId): string {
  const info = SPELLS[spell]
  return `${info.name} (${info.cost} ${info.pays === 'mp' ? 'MP' : 'Divinity'})`
}

/** The Switch weapon button: "Switch to Longbow", or "Switch to bare hands" when the other hand is empty. */
export function switchWeaponLabel(unit: BattleUnit): string {
  const other = unit.spareWeapon?.weapon
  return `Switch to ${other ? gearInfo(other).name : 'bare hands'}`
}
