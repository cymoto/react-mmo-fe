/**
 * The fight card: pops up over the board for every attack, spell and ability.
 *
 * The one acting stands on the left and everyone it affected stands grouped
 * on the right, over a background made from the terrain under the first of
 * them. The one acting jumps in (a CSS animation), and at the jump either:
 * - the parry arrow game starts, when the defender is an adventurer who can
 *   parry (the enemy turn waits for the answer): one arrow per jump, and the
 *   attacker jumps in again for each arrow (ParryCard), or
 * - each one affected shows what happened ("-5", "Dodged", "+8"), then it closes (SceneCard).
 * When Penelope takes a hit for the ally she guards, the ally stands behind her and she leaps in front
 * (fighter-guard-leap in fightCard.css). A hero swinging a great hammer (or Penelope's spiked club) doesn't hop: it leans back for a long windup,
 * holds, then smashes down and the card shakes (hammerSmash.ts, useHammerSmash.ts).
 *
 * Both are built on the stage in FightStage.tsx, and so are the other
 * quick-time games (casting a spell in CastCard.tsx, aiming a ranged attack
 * in AimCard.tsx). The plain parts (background, facing, animation row) are in
 * fightCardLook.ts, and the timings in src/config/battleTimings.ts (and fightTimings.ts).
 */
import { findUnit, type Battle } from '../../../battle/battleState'
import type { PendingParry } from '../../../battle/attacks/parry'
import { terrainAt, type FightScene } from '../../../battle/scenes/scenes'
import { useFightTime } from '../../settings/settings'
import { resultText } from '../battleText'
import { Fragment } from 'react'
import { actingRow, affectedUnits, guardedAllyOf, selfResult } from './fightCardLook'
import { Fighter, FightStage } from './FightStage'
import { hitAtMsFor, playsSmash } from './hammerSmash'
import { JUMP_AT_MS } from '../../../config/battleTimings'
import { blocksSoFar } from '../minigames/parry/parryBeats'
import { ParryPrompt } from '../minigames/parry/ParryPrompt'
import { ShieldBlock } from './ShieldBlock'
import { ItemOverHead } from './ItemOverHead'
import { itemOverHeadFor } from './itemOverHead'
import { SceneEffect } from '../effects/SceneEffect'
import { GUARD_ROW } from '../../../sprites/attackRows'
import type { BattleControls } from '../controls/useBattleControls'
import { useTrueAfter } from '../minigames/useCardClocks'
import { useParryBeats } from '../minigames/parry/useParryBeats'

/** A played-back attack, spell or ability: what happened to each one affected, shown after the jump. */
export const SceneCard = ({ battle, scene, controls }: { battle: Battle; scene: FightScene; controls: BattleControls }) => {
  const actor = findUnit(battle, scene.actorId)
  // A great hammer's smash lands later than a hop, so what happened shows at its impact instead.
  const jumped = useJumped(hitAtMsFor(actor, scene.action))
  const affected = affectedUnits(battle, scene)
  // Cast on yourself: nobody on the right, and what happened shows under the caster.
  const own = selfResult(scene)
  // Using an item (a potion): its picture rises over the one using it (see ItemOverHead.tsx).
  const item = itemOverHeadFor(scene)
  if (!actor || (affected.length === 0 && !own)) return null
  return (
    <FightStage
      battle={battle}
      actor={actor}
      attackRow={actingRow(actor, scene.action)}
      title={`${actor.name} ${scene.action}`}
      terrain={scene.terrain}
      controls={controls}
      actorLabel={own && jumped ? resultText(own) : undefined}
      // With nobody to jump at, the caster stays in place, so the effect plays right over them.
      stayPut={own !== null}
      // A normal attack with a great hammer: a long windup, a held beat, then a heavy smash.
      smash={own === null && playsSmash(actor, scene.action)}
      actorOverlay={item && <ItemOverHead item={item} />}
    >
      {affected.map(({ unit, result }) => {
        // Penelope's Bodyguard: she leaps in front of the ally she guards (who stands behind her) and takes the hit,
        // playing her Bodyguard pose once (club planted, arm out) and holding its last frame.
        const ally = guardedAllyOf(battle, result)
        return (
          <Fragment key={unit.id}>
            <Fighter battle={battle} unit={unit} role="defender" controls={controls} label={jumped ? resultText(result) : undefined} leapIn={ally !== undefined} row={ally ? GUARD_ROW : undefined} />
            {ally && <Fighter battle={battle} unit={ally} role="defender" controls={controls} bystander />}
          </Fragment>
        )
      })}
      {/* The arrow, spell or slash flying across the card: a see-through layer over it (see SceneEffect.tsx). */}
      <SceneEffect scene={scene} battle={battle} />
    </FightStage>
  )
}

/**
 * An enemy's attack on an adventurer who can parry: a quick-time beat per arrow. Each beat the
 * attacker jumps in and swings again, and one arrow shows at the top of the jump (see ParryPrompt.tsx).
 */
export const ParryCard = ({ battle, parry, controls }: { battle: Battle; parry: PendingParry; controls: BattleControls }) => {
  const { beat, press, windowMs } = useParryBeats(parry.arrows, controls.answerParry, JUMP_AT_MS * useFightTime())
  const attacker = findUnit(battle, parry.attackerId)
  const defender = findUnit(battle, parry.targetId)
  const blocks = blocksSoFar(parry.arrows, beat)
  if (!attacker || !defender) return null
  return (
    <FightStage
      battle={battle}
      actor={attacker}
      attackRow={actingRow(attacker, 'attacks')}
      title={`${attacker.name} attacks ${defender.name}`}
      terrain={terrainAt(battle.map, defender.tile)}
      controls={controls}
      // A new key each beat makes React draw the attacker afresh, so its jump and attack row play again.
      actorKey={beat.pressed.length}
      below={<ParryPrompt arrows={parry.arrows} beat={beat} windowMs={windowMs} onPress={press} />}
    >
      <Fighter
        battle={battle}
        unit={defender}
        role="defender"
        controls={controls}
        // Each arrow parried raises the shield. The key changes on every block, so the animation plays each time.
        overlay={blocks > 0 && <ShieldBlock key={blocks} />}
      />
    </FightStage>
  )
}

/**
 * False at first, then true once the hit lands: the top of the one acting's jump (JUMP_AT_MS),
 * or a smash's impact (`hitAtMs`), scaled by the fight speed.
 */
const useJumped = (hitAtMs = JUMP_AT_MS): boolean => {
  return useTrueAfter(hitAtMs * useFightTime())
}
