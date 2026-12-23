/**
 * The plain parts of the casting card (CastCard.tsx): who stands where on it,
 * what it says when the cast is done, and the attempt it sends to the rules
 * (see battle/castAttempt.ts for how the rules judge it).
 */
import { victims } from '../../battle/aimedSpells'
import { findUnit, type Battle } from '../../battle/battleState'
import type { CastAttempt, CastJudgement } from '../../battle/castAttempt'
import type { Tile } from '../../battle/grid'
import { terrainAt, type Terrain } from '../../battle/scenes'
import { SPELLS, type SpellId } from '../../battle/spells'
import type { BattleUnit } from '../../battle/units'

/** A spell the player has aimed but not cast yet: the casting game decides how it goes. Either `target` (a unit's id) or `at` (a tile) is set. */
export interface PendingCast {
  unit: string
  spell: SpellId
  target?: string
  at?: Tile
}

/** Who stands on the right of the card (nobody when the caster casts on themselves), and the ground under them. */
export interface CastStage {
  caster: BattleUnit | undefined
  targets: BattleUnit[]
  terrain: Terrain
}

/** The card's line-up for a pending cast: the spell's target, or everyone an aimed spell would hit. */
export function castStage(battle: Battle, cast: PendingCast): CastStage {
  const caster = findUnit(battle, cast.unit)
  if (cast.at) {
    const hit = caster ? victims(battle, caster, cast.spell, cast.at) : []
    return { caster, targets: hit, terrain: terrainAt(battle.map, hit[0]?.tile ?? cast.at) }
  }
  const target = cast.target ? findUnit(battle, cast.target) : undefined
  const onSelf = !target || target.id === cast.unit
  return { caster, targets: onSelf ? [] : [target], terrain: terrainAt(battle.map, (target ?? caster)?.tile ?? { x: 0, y: 0 }) }
}

/** The attempt when the typing went wrong (a wrong letter) or took too long: the hand never got stopped. */
export function typingFailed(typingSeconds: number, mistyped: boolean): CastAttempt {
  return { typingSeconds, timerMiss: 0.5, mistyped }
}

/** The attempt once the hand is stopped (or ran out, with a miss of 0.5). */
export function stoppedTimer(typingSeconds: number, timerMiss: number): CastAttempt {
  return { typingSeconds, timerMiss, mistyped: false }
}

/** What the card says when the cast is done: "Power ×1.18", or "Fizzled!". */
export function castResultText(judgement: CastJudgement): string {
  return judgement.fizzled ? 'Fizzled!' : `Power ×${judgement.power.toFixed(2)}`
}

/** True for a move that goes through the casting game first: any spell. A normal attack and miracles don't. */
export function needsCastingGame(move: 'attack' | SpellId): move is SpellId {
  return move !== 'attack' && SPELLS[move].school === 'spell'
}

/** The command that casts the pending spell, with how the casting game went (the quest and player are filled in when it's sent). */
export function castActionFor(cast: PendingCast, attempt: CastAttempt): Record<string, unknown> {
  const { unit, spell, target, at } = cast
  return at ? { type: 'castSpellAt', unit, spell, at, attempt } : { type: 'castSpell', unit, spell, target, attempt }
}
