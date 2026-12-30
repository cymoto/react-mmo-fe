/**
 * The plain parts of the casting card (CastCard.tsx): who stands where on it,
 * the steps its game goes through, what it says when the cast is done, and
 * the attempt it sends to the rules (see battle/castAttempt.ts for how the
 * rules judge it).
 */
import { victims } from '../../../../battle/magic/aimedSpells'
import { findUnit, type Battle } from '../../../../battle/battleState'
import type { CastAttempt, CastJudgement } from '../../../../battle/minigames/castAttempt'
import type { Tile } from '../../../../battle/grid'
import { terrainAt, type Terrain } from '../../../../battle/scenes/scenes'
import { SPELLS, type SpellId } from '../../../../battle/magic/spells'
import type { BattleUnit } from '../../../../battle/units'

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

/** Where the ground comes from when neither a target nor the caster can be found: the map's top left tile. */
const CORNER: Tile = { x: 0, y: 0 }

/** The card's line-up for a pending cast: the spell's target, or everyone an aimed spell would hit. */
export const castStage = (battle: Battle, cast: PendingCast): CastStage => {
  const caster = findUnit(battle, cast.unit)
  return cast.at ? aimedCastStage(battle, cast, caster, cast.at) : unitCastStage(battle, cast, caster)
}

/** A spell aimed at a tile (Fireball, Lightning Bolt): everyone it would hit, over the first one's ground (or the tile's). */
const aimedCastStage = (battle: Battle, cast: PendingCast, caster: BattleUnit | undefined, at: Tile): CastStage => {
  const hit = caster ? victims(battle, caster, cast.spell, at) : []
  return { caster, targets: hit, terrain: terrainAt(battle.map, hit[0]?.tile ?? at) }
}

/** A spell cast on one unit: that unit on the right (nobody, cast on yourself), over its ground (or the caster's). */
const unitCastStage = (battle: Battle, cast: PendingCast, caster: BattleUnit | undefined): CastStage => {
  const target = cast.target ? findUnit(battle, cast.target) : undefined
  const onSelf = !target || target.id === cast.unit
  const groundUnit = target ?? caster
  return { caster, targets: onSelf ? [] : [target], terrain: terrainAt(battle.map, groundUnit?.tile ?? CORNER) }
}

/** The card's title, like "Mira casts Fireball". */
export const castTitle = (caster: BattleUnit, spell: SpellId): string => {
  return `${caster.name} casts ${SPELLS[spell].name}`
}

/**
 * The step the casting game is on (useCastingGame.ts runs it):
 * typing the words, then the circle timer (which remembers how long the typing took),
 * then the result (the attempt to send, and how the rules will judge it).
 */
export type CastPhase =
  | { kind: 'typing' }
  | { kind: 'timer'; typingSeconds: number }
  | { kind: 'result'; attempt: CastAttempt; judgement: CastJudgement }

/** How the cast went, once the game is over (null while it's still being played). */
export const castJudgementOf = (phase: CastPhase): CastJudgement | null => {
  return phase.kind === 'result' ? phase.judgement : null
}

/** The attempt to send, once the game is over (null while it's still being played). */
export const castAttemptOf = (phase: CastPhase): CastAttempt | null => {
  return phase.kind === 'result' ? phase.attempt : null
}

/** The attempt when the typing went wrong (a wrong letter) or took too long: the hand never got stopped. */
export const typingFailed = (typingSeconds: number, mistyped: boolean): CastAttempt => {
  return { typingSeconds, timerMiss: RAN_OUT_MISS, mistyped }
}

/** How far off the hand counts as when it went round too many times without a stop: the far side of the circle. */
export const RAN_OUT_MISS = 0.5

/** The attempt once the hand is stopped (or ran out, with a miss of RAN_OUT_MISS). */
export const stoppedTimer = (typingSeconds: number, timerMiss: number): CastAttempt => {
  return { typingSeconds, timerMiss, mistyped: false }
}

/** What the card says when the cast is done: "Power ×1.18", or "Fizzled!". */
export const castResultText = (judgement: CastJudgement): string => {
  return judgement.fizzled ? 'Fizzled!' : `Power ×${judgement.power.toFixed(2)}`
}

/** True for a move that goes through the casting game first: any spell. A normal attack, the pistol, Dash and miracles don't. */
export const needsCastingGame = (move: 'attack' | 'pistol' | 'dash' | SpellId): move is SpellId => {
  return move !== 'attack' && move !== 'pistol' && move !== 'dash' && SPELLS[move].school === 'spell'
}

/** The command that casts the pending spell, with how the casting game went (the quest and player are filled in when it's sent). */
export const castActionFor = (cast: PendingCast, attempt: CastAttempt): Record<string, unknown> => {
  const { unit, spell, target, at } = cast
  return at ? { type: 'castSpellAt', unit, spell, at, attempt } : { type: 'castSpell', unit, spell, target, attempt }
}
