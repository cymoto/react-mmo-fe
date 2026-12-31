/**
 * The words the battle screen shows, worked out as plain text so they can
 * be tested: the "what to do now" line, what happened to each unit on a
 * fight card, and the enemies' turn order.
 */
import { hasBarrier } from '../../battle/statusEffects/barrier'
import { findUnit, type Battle } from '../../battle/battleState'
import { enemyTurnOrder } from '../../battle/turns/enemyPhase'
import { walkRangeLeft } from '../../battle/board/walkRange'
import type { SceneResult } from '../../battle/scenes/scenes'
import { isAimed, SPELLS, type SpellId } from '../../battle/magic/spells'
import { supplyCost } from '../../battle/party/supplies'
import type { BattleUnit } from '../../battle/units'
import { RESOURCE_LABELS } from '../../map/resources'
import { isSpellMove, isTalentMove, type Mode, type Move } from './controls/battleModes'
import { FAE_TALENTS } from '../../config/faeTalents'

/** The parts of the controls the status line looks at. */
export interface StatusInput {
  mode: Mode
  selected: BattleUnit | undefined
  /** The gold arrow, tile by tile, starting with the tile the adventurer stands on. */
  arrow: unknown[]
}

/** One line telling the player what they can do right now. */
export const statusLine = (battle: Battle, controls: StatusInput): string => {
  if (battle.result === 'won') return 'Victory!'
  if (battle.result === 'lost') return 'Defeat.'
  if (battle.parry) return 'Parry! Press the arrows in order (arrow keys or WASD) before the bar runs out.'
  const { mode, selected } = controls
  if (mode.kind === 'moving' && selected) {
    // The arrow starts on the adventurer's own tile, so one tile of it isn't a step.
    return `${selected.name}: ${controls.arrow.length - 1} of ${walkRangeLeft(selected)} moves. Click a blue tile to walk there.`
  }
  if (mode.kind === 'walking') return `${selected?.name ?? 'The adventurer'} is on the way.`
  if (mode.kind === 'acting' && selected) return `${selected.name}: attack a red enemy, pick a spell, or wait.`
  if (mode.kind === 'targeting' && selected && isSpellMove(mode.move) && isAimed(mode.move)) {
    return `${selected.name}: click an orange tile to aim ${SPELLS[mode.move].name}. Red shows what it will hit.`
  }
  if (mode.kind === 'targeting' && selected && mode.move === 'fairydust') {
    return `${selected.name}: click an orange tile to scatter ${FAE_TALENTS.fairydust.name} there. Red shows the square it covers.`
  }
  if (mode.kind === 'targeting' && selected && mode.move === 'blink') {
    return `${selected.name}: click an orange tile to ${FAE_TALENTS.blink.name.toLowerCase()} there (through anything, not onto a lake).`
  }
  if (mode.kind === 'targeting' && selected && mode.move === 'dash') {
    return `${selected.name}: click an orange tile to dash there (straight, through enemies, over lakes).`
  }
  if (mode.kind === 'targeting' && selected) {
    return `${selected.name}: click who to ${targetingVerb(mode.move)}.`
  }
  return 'Click an adventurer to move them, then act. Grey ones have acted this turn.'
}

/** What the picked move does to whoever is clicked: "attack", "shoot" (the default captain's pistol) or "cast Heal on". */
const targetingVerb = (move: Move): string => {
  if (move === 'attack') return 'attack'
  if (move === 'pistol') return 'shoot'
  if (move === 'dash') return 'dash to'
  if (isTalentMove(move)) return `use ${FAE_TALENTS[move].name} on`
  return `cast ${SPELLS[move].name} on`
}

/** What happened to one unit on a fight card, short enough to sit under its picture: "-5", "+8", "Dodged". */
export const resultText = (result: SceneResult): string => {
  switch (result.change) {
    case 'hit':
      return `-${result.amount}`
    case 'heal':
      return `+${result.amount}`
    case 'mp':
      return `-${result.amount} MP`
    case 'mpUp':
      return `+${result.amount} MP`
    case 'divinityUp':
      return `+${result.amount} Divinity`
    case 'shield':
      return 'Barrier'
    case 'haste':
      return 'Haste'
    case 'determination':
      return 'Determination'
    // Vairess's Fae talents (see uniqueHeroes/combat/talents/).
    case 'dusted':
      return 'Dusted'
    case 'sparkle':
      return FAE_TALENTS.sparkleshield.name
    case 'faeTrick':
      return FAE_TALENTS.faeTrick.name
    case 'blink':
      return FAE_TALENTS.blink.name
    default:
      // A dodge, or (with a sparkle) her Fae trick saving her from a lethal hit.
      return result.slippedAway ? 'Slipped away!' : 'Dodged'
  }
}

/** "1. Skeleton, 2. Skeleton archer, 3. The Bone Abbot": the living enemies in the order they act, matching the numbers on the board. */
export const enemyTurnOrderText = (battle: Battle): string => {
  return enemyTurnOrder(battle)
    .map((id, index) => `${index + 1}. ${findUnit(battle, id)!.name}`)
    .join(', ')
}

/** The hover text over a unit on the board: "Bo: 12 / 20 HP", plus how long a Barrier lasts if one is up. */
export const unitTitle = (unit: BattleUnit): string => {
  const barrier = hasBarrier(unit) ? `, Barrier for ${unit.barrierTurns} more turns` : ''
  return `${unit.name}: ${unit.hp} / ${unit.maxHp} HP${barrier}`
}

/** "Needs 1 arrows" when the party's supplies don't cover the move (shown when hovering its greyed-out button), else undefined. */
export const supplyShortNote = (battle: Battle, unit: BattleUnit, move: Move): string | undefined => {
  // Dash and the Fae talents use no supplies.
  const cost = move === 'dash' || isTalentMove(move) ? null : supplyCost(unit, move)
  if (!cost || battle.supplies[cost.kind] >= cost.amount) return undefined
  return `Needs ${cost.amount} ${RESOURCE_LABELS[cost.kind].toLowerCase()}`
}

/** A spell's menu button: "Fireball (3 MP)" or "Heal (2 Divinity)". */
export const spellButtonLabel = (spell: SpellId): string => {
  const info = SPELLS[spell]
  return `${info.name} (${info.cost} ${info.pays === 'mp' ? 'MP' : 'Divinity'})`
}
