/**
 * Casting on your turn: a spell or miracle on one unit, or an aimed spell at a tile.
 *
 * Casting a spell (not a miracle) comes with how the casting game went (see
 * castAttempt.ts): a good cast hits harder, and a fizzle does nothing and
 * costs no MP or crystals, but still uses the adventurer's turn (so a bad
 * cast can't be tried again for free). Every spell and miracle uses up the
 * party's supplies (see supplies.ts).
 *
 * Like every command, a cast that isn't allowed gives back the same battle.
 * Casting on a unit is in spellCasting.ts, at a tile in aimedSpells.ts.
 */
import { castAction, withChangesScene } from '../scenes/scenes'
import type { SeededDice } from '../../core/random'
import { addLog, afterHurt, findUnit, replaceUnit, type Battle } from '../battleState'
import type { Tile } from '../grid'
import { canCastAt, castAt } from '../magic/aimedSpells'
import { canRevive } from '../magic/revive'
import { canCast, isSpellId, SPELLS, type SpellId } from '../magic/spells'
import { castOnTarget } from '../magic/spellCasting'
import { judgeSpellCast } from '../minigames/castAttempt'
import { canAfford, paySupplies } from '../party/supplies'
import type { BattleUnit } from '../units'
import { done, readyAdventurer } from './actingUnit'
import { endTurnIfEveryoneActed } from './endTurn'
import { withFacingToward } from '../board/facing'

/**
 * Cast a spell or miracle the adventurer knows on a target in range.
 * `attempt` is what the screen measured in the casting game (see castAttempt.ts); left out, it's a plain cast.
 */
export const castSpell = (battle: Battle, unitId: string, spell: string, targetId: string, dice: SeededDice, attempt?: unknown): Battle => {
  const ready = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!ready || !target || !isSpellId(spell) || !canCastOnUnit(battle, ready, spell, target) || !canAfford(battle, ready, spell)) return battle
  // The caster turns toward the target (see board/facing.ts), even if the spell fizzles.
  const unit = withFacingToward(ready, target.tile)

  const judged = judgeSpellCast(battle, unit, spell, attempt)
  if (judged.fizzled) return fizzle(battle, unit, spell, dice)
  const cast = castOnTarget(paySupplies(battle, unit, spell), done(unit), spell, target, dice, judged.power)
  // A damage spell may have felled the target (and won the battle).
  return endTurnIfEveryoneActed(afterHurt(cast, findUnit(cast, target.id)!), dice)
}

/** True if the spell can go on that unit: Revive on a fallen ally (see revive.ts), anything else on someone standing. */
export const canCastOnUnit = (battle: Battle, unit: BattleUnit, spell: SpellId, target: BattleUnit): boolean => {
  return SPELLS[spell].targets === 'fallen' ? canRevive(battle, unit, spell, target) : canCast(unit, spell, target, battle.map)
}

/** Cast an aimed spell (Fireball, Lightning Bolt, Ice Wall) at a tile. See aimedSpells.ts for what it hits, and castSpell for `attempt`. */
export const castSpellAt = (battle: Battle, unitId: string, spell: string, at: Tile, dice: SeededDice, attempt?: unknown): Battle => {
  const ready = readyAdventurer(battle, unitId)
  if (!ready || !isSpellId(spell) || !canCastAt(battle, ready, spell, at) || !canAfford(battle, ready, spell)) return battle
  // The caster turns toward the tile they aim at (see board/facing.ts), even if the spell fizzles.
  const unit = withFacingToward(ready, at)

  const judged = judgeSpellCast(battle, unit, spell, attempt)
  if (judged.fizzled) return fizzle(battle, unit, spell, dice)
  const paid = paySupplies(battle, unit, spell)
  const cast = castAt(replaceUnit(paid, done(unit)), unit.id, spell, { x: at.x, y: at.y }, dice, judged.power)
  const shown = withChangesScene(battle, cast, unit.id, castAction(SPELLS[spell].name))
  return endTurnIfEveryoneActed(shown, dice)
}

/**
 * The casting game went badly: the spell fizzles. Nothing is paid and nothing
 * happens to anyone, but the adventurer has used their turn. (The casting card
 * already showed the fizzle, so there's no fight scene.)
 */
const fizzle = (battle: Battle, unit: BattleUnit, spell: SpellId, dice: SeededDice): Battle => {
  const flubbed = addLog(replaceUnit(battle, done(unit)), `${unit.name}’s ${SPELLS[spell].name} fizzles. No MP or crystals are used.`)
  return endTurnIfEveryoneActed(flubbed, dice)
}
