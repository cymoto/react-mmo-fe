/**
 * The commands the battle screen sends to the rules, built as plain values.
 * Each is a battle action without its owner and player: useBattleControls.ts
 * adds those (ownedAction in battleOwner.ts) when it sends one. The full
 * shapes are in core/actions.ts.
 *
 * The casting and aiming cards build their own (castActionFor in castCard.ts,
 * shotActionFor in aimCard.ts), since they carry how the quick-time game went.
 */
import type { Tile } from '../../../battle/grid'
import type { SpellId } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import type { Move } from './battleModes'
import type { ItemId } from '../../../items/items'
import type { FaeTalentId } from '../../../config/faeTalents'

/** A battle command before the battle it's for and the player are added. */
export type BattleCommand = Record<string, unknown>

/** Sends one battle command to the rules, with the battle's owner (the quest's or the fight's id) and the player filled in. */
export type SendBattleAction = (command: BattleCommand) => void

/** Walk an adventurer to a tile. */
export const walkCommand = (unitId: string, to: Tile): BattleCommand => {
  return { type: 'moveUnit', unit: unitId, to }
}

/** Take back an adventurer's walk (they go back to where they started it). */
export const cancelMoveCommand = (unitId: string): BattleCommand => {
  return { type: 'cancelMove', unit: unitId }
}

/**
 * Use a move on a unit straight away: a normal attack (a melee one; ranged ones go through the
 * aiming card first), or a spell cast on one unit (a miracle; spells go through the casting card first).
 */
export const moveCommand = (unit: BattleUnit, move: Move, target: BattleUnit): BattleCommand => {
  if (move === 'attack') return { type: 'attackUnit', unit: unit.id, target: target.id }
  if (move === 'pistol') return { type: 'shootPistol', unit: unit.id, target: target.id }
  return { type: 'castSpell', unit: unit.id, spell: move, target: target.id }
}

/** Noelani dashes to a tile (see uniqueHeroes/combat/dash.ts). */
export const dashCommand = (unitId: string, to: Tile): BattleCommand => {
  return { type: 'dash', unit: unitId, to }
}

/** Vairess uses a Fae talent: on a tile for Fairydust or Blink, or on herself (no tile) for the others (see uniqueHeroes/combat/talents/). */
export const talentCommand = (unitId: string, talent: FaeTalentId, target?: Tile): BattleCommand => {
  return target ? { type: 'useFaeTalent', unit: unitId, talent, target } : { type: 'useFaeTalent', unit: unitId, talent }
}

/** Penelope guards the ally next to her (see uniqueHeroes/combat/bodyguard.ts). */
export const bodyguardCommand = (unitId: string, allyId: string): BattleCommand => {
  return { type: 'bodyguard', unit: unitId, ally: allyId }
}

/** Cast an aimed spell at a tile straight away (one that skips the casting game). */
export const castAtCommand = (unitId: string, spell: SpellId, at: Tile): BattleCommand => {
  return { type: 'castSpellAt', unit: unitId, spell, at }
}

/** The unit uses one of its items on someone (its own id, or an ally's). It doesn't end their go. */
export const useItemCommand = (unitId: string, item: ItemId, targetId: string): BattleCommand => {
  return { type: 'useItem', unit: unitId, item, target: targetId }
}

/** The adventurer waits (ends their go without acting). */
export const waitCommand = (unitId: string): BattleCommand => {
  return { type: 'waitUnit', unit: unitId }
}

/** End the party's turn (the enemies go next). */
export const endTurnCommand = (): BattleCommand => {
  return { type: 'endTurn' }
}

/** Give up: the battle is lost, just as if the party had been beaten (see battle/turns/giveUp.ts). */
export const giveUpCommand = (): BattleCommand => {
  return { type: 'giveUpBattle' }
}

/** The arrows pressed in the parry arrow game (like ["up", "left"]). */
export const answerParryCommand = (keys: string[]): BattleCommand => {
  return { type: 'answerParry', keys }
}
