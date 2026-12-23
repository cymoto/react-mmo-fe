/**
 * The fight card: pops up over the board for every attack, spell and ability.
 *
 * The one acting stands on the left and everyone it affected stands grouped
 * on the right, over a background made from the terrain under the first of
 * them. The one acting jumps in (a CSS animation), and at the jump either:
 * - the parry arrow game starts, when the defender is an adventurer who can
 *   parry (the enemy turn waits for the answer): one arrow per jump, and the
 *   attacker jumps in again for each arrow, or
 * - each one affected shows what happened ("-5", "Dodged", "+8"), then it closes.
 *
 * The other quick-time games (casting a spell in CastCard.tsx, aiming a ranged
 * attack in AimCard.tsx) are built from the same stage and fighters.
 *
 * The plain parts (background, facing, animation row) are in fightCardLook.ts.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { findUnit, type Battle } from '../../battle/battleState'
import type { PendingParry } from '../../battle/parry'
import { terrainAt, type FightScene, type Terrain } from '../../battle/scenes'
import type { BattleUnit } from '../../battle/units'
import { useFightTime } from '../settings'
import { partyIndexOf } from './boardLook'
import { resultText } from './battleText'
import { actingRow, affectedUnits, backgroundFor, facesWrongWay, selfResult, type FighterRole } from './fightCardLook'
import { ParryPrompt, useParryBeats } from './ParryPrompt'
import { SceneEffect } from './SceneEffect'
import type { BattleControls } from './useBattleControls'
import { UnitSprite } from './UnitSprite'

/** When, after the card opens, the attacker reaches the top of its jump (milliseconds at normal speed; the CSS jump matches it). */
export const JUMP_AT_MS = 350
/** How long a card without a parry stays up, at normal speed. */
export const SCENE_MS = 1400
/** How long the attacker's whole jump takes, at normal speed (twice JUMP_AT_MS: up, then back). */
const JUMP_MS = 700

/** A played-back attack, spell or ability: what happened to each one affected, shown after the jump. */
export function SceneCard({ battle, scene, controls }: { battle: Battle; scene: FightScene; controls: BattleControls }) {
  const jumped = useJumped()
  const actor = findUnit(battle, scene.actorId)
  const affected = affectedUnits(battle, scene)
  // Cast on yourself: nobody on the right, and what happened shows under the caster.
  const own = selfResult(scene)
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
    >
      {affected.map(({ unit, result }) => (
        <Fighter key={unit.id} battle={battle} unit={unit} role="defender" controls={controls} label={jumped ? resultText(result) : undefined} />
      ))}
      {/* The arrow, spell or slash flying across the card: a see-through layer over it (see SceneEffect.tsx). */}
      <SceneEffect scene={scene} battle={battle} />
    </FightStage>
  )
}

/**
 * An enemy's attack on an adventurer who can parry: a quick-time beat per arrow. Each beat the
 * attacker jumps in and swings again, and one arrow shows at the top of the jump (see ParryPrompt.tsx).
 */
export function ParryCard({ battle, parry, controls }: { battle: Battle; parry: PendingParry; controls: BattleControls }) {
  const { beat, press, windowMs } = useParryBeats(parry.arrows, controls.answerParry, JUMP_AT_MS * useFightTime())
  const attacker = findUnit(battle, parry.attackerId)
  const defender = findUnit(battle, parry.targetId)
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
      <Fighter battle={battle} unit={defender} role="defender" controls={controls} />
    </FightStage>
  )
}

/** What a fight stage needs: who's acting, what they play, the card's title and ground, the ones affected (children), and what goes under them. */
interface FightStageProps {
  battle: Battle
  actor: BattleUnit
  attackRow: string
  title: string
  terrain: Terrain
  controls: BattleControls
  children: ReactNode
  below?: ReactNode
  /** What happened to the one acting, shown under them (when they cast on themselves). */
  actorLabel?: string
  /** True to skip the jump (casting on yourself): the one acting casts where they stand. */
  stayPut?: boolean
  /** Change this to play the one acting's jump and attack row again (each parry beat). */
  actorKey?: number
  /** Called when the card is pressed (a click, or a finger touching it): the aiming card fires with it. */
  onPress?: () => void
}

/** The card itself: background, the one acting on the left, the ones affected (children) on the right, and what goes under them. */
function FightStage({ battle, actor, attackRow, title, terrain, controls, children, below, actorLabel, stayPut = false, actorKey = 0, onPress }: FightStageProps) {
  // The jump, and the one acting's attack row (played once over it), follow the fight speed setting (see settings.tsx).
  const jumpMs = JUMP_MS * useFightTime()
  return (
    // --jump-time is a CSS variable: the fight-jump animation in index.css reads its length from it.
    // onPointerDown fires the moment a mouse button or finger goes down (a click waits for it to come back up), which matters
    // for timing. Only the main button counts (button 0, which a finger is too), so a right-click doesn't press it.
    <div
      className="fight-card"
      role="dialog"
      aria-label={title}
      style={{ '--jump-time': `${jumpMs}ms` } as CSSProperties}
      onPointerDown={onPress && ((event) => event.button === 0 && onPress())}
    >
      <div className="fight-stage" style={{ backgroundImage: `url('${backgroundFor(terrain)}')` }}>
        <Fighter key={actorKey} battle={battle} unit={actor} role="attacker" controls={controls} row={attackRow} durationMs={jumpMs} label={actorLabel} stayPut={stayPut} />
        <div className="fight-group">{children}</div>
      </div>
      <p className="fight-title">{title}</p>
      {below}
    </div>
  )
}

/** What one fighter needs. `label` is what happened to it; `row` and `durationMs` play an animation row once (the one acting). */
interface FighterProps {
  battle: Battle
  unit: BattleUnit
  role: FighterRole
  controls: BattleControls
  label?: string
  row?: string
  durationMs?: number
  /** True for a one acting that doesn't jump (casting on itself). */
  stayPut?: boolean
  /** Drawn over the fighter, not turned with it (the aiming card's crosshair). */
  overlay?: ReactNode
}

/**
 * One fighter, with an optional label under it (what happened to it). Each is turned to face
 * the other side (see facesWrongWay). The classes fighter-attacker and fighter-defender are how
 * SceneEffect.tsx finds where the fighters stand, so they must stay.
 */
function Fighter({ battle, unit, role, controls, label, row, durationMs, stayPut = false, overlay }: FighterProps) {
  return (
    <div className={`fighter fighter-${role}${stayPut ? ' fighter-in-place' : ''}`}>
      <div className={facesWrongWay(role, unit.side) ? 'fighter-body fighter-mirrored' : 'fighter-body'}>
        <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} row={row} once={row !== undefined} durationMs={durationMs} />
      </div>
      {overlay}
      {label && <span className="fighter-label">{label}</span>}
    </div>
  )
}

/** False at first, then true once the one acting reaches the top of its jump (JUMP_AT_MS, scaled by the fight speed). */
function useJumped(): boolean {
  return useAfter(JUMP_AT_MS * useFightTime())
}

/** False at first, then true once `ms` milliseconds have passed since the component appeared. */
function useAfter(ms: number): boolean {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), ms)
    // If the card closes first, the cleanup stops the timer so it can't fire on a card that's gone.
    return () => clearTimeout(timer)
  }, [ms])
  return done
}

// The casting card (CastCard.tsx) and the aiming card (AimCard.tsx) are built from the same stage and fighters.
export { FightStage, Fighter }
