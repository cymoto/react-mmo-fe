import type { EquippedGear } from '../../../gear/gear'
import { findAdventurer } from '../../../heroes/adventurers'
import type { BattleUnit } from '../../../battle/units'
import type { Game } from '../../useGame'

/**
 * What a unit is wearing: the armor comes from the adventurer; the weapon is whichever one they hold right now (they can switch).
 * A garrison troop or a bandit isn't an adventurer: it carries its outfit on the unit (see troops.ts and enemies.ts).
 */
export const gearInHand = (game: Game, unit: BattleUnit): EquippedGear | null => {
  // The outfit's armor is drawn from the unit itself (see spriteLayersFor), so only the weapon in hand is passed.
  if (unit.outfit) return { armor: null, weapon: unit.weapon ?? unit.outfit.weapon }
  const gear = unit.side === 'party' ? findAdventurer(game.state.adventurers, unit.id)?.gear : undefined
  return gear ? { ...gear, weapon: unit.weapon } : null
}
