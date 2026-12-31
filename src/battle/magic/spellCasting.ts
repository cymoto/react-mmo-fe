/**
 * Casting a spell or miracle on one unit, inside the battle. Adventurers do
 * it on your turn (see castSpell in playerCasting.ts) and an enemy priest does
 * it on the enemy turn (see enemyPhase.ts), so both sides share this.
 *
 * spells.ts works out what the spell does to the two units; this puts the
 * changed units back into the battle, writes the log line and adds the fight
 * scene. (Aimed spells, cast at a tile, are in aimedSpells.ts.) A damage spell at the ally Penelope
 * guards hits her instead, worked out against her (see uniqueHeroes/combat/guardLinks.ts).
 */
import type { SeededDice } from '../../core/random'
import { addLog, replaceUnit, type Battle } from '../battleState'
import { castAction, withChangesScene } from '../scenes/scenes'
import { SPELLS, type SpellId } from './spells'
import { castOn } from './spellEffects'
import type { BattleUnit } from '../units'
import { hitTakerOf, takesTheHitLine } from '../../uniqueHeroes/combat/guardLinks'

/**
 * The caster casts the spell on the target (check canCast or canCastOnUnit first):
 * the caster pays, the target changes, the log says what happened, and a fight
 * scene shows it. Casting on yourself makes you the scene's target too.
 * `power` multiplies a damage spell's damage (how well the casting game went, see castAttempt.ts); enemies leave it at 1.
 */
export const castOnTarget = (battle: Battle, caster: BattleUnit, spell: SpellId, meant: BattleUnit, dice: SeededDice, power = 1): Battle => {
  const target = SPELLS[spell].effect === 'damage' ? hitTakerOf(battle, meant) : meant
  const result = castOn(caster, spell, target, dice, power)
  // The caster first, then the target: when they're the same unit, the target's copy is the one kept.
  const cast = addLog(replaceUnit(replaceUnit(battle, result.caster), result.target), ...guardLines(target, meant), result.line)
  return withChangesScene(battle, cast, caster.id, castAction(SPELLS[spell].name), [], target.id === caster.id)
}

/** "Penelope takes the hit for Bran." when the spell went to her instead of the ally she guards; nothing otherwise. */
const guardLines = (target: BattleUnit, meant: BattleUnit): string[] => {
  return target.id === meant.id ? [] : [takesTheHitLine(target, meant)]
}
