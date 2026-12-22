/**
 * The fight card: pops up over the board for every attack, spell and ability.
 *
 * The one acting stands on the left and everyone it affected stands grouped
 * on the right, over a background made from the terrain under the first of
 * them. The one acting jumps in (a CSS animation), and at the jump either:
 * - the parry arrow game starts, when the defender is an adventurer who can
 *   parry (the enemy turn waits for the answer), or
 * - each one affected shows what happened ("-5", "Dodged", "+8"), then it closes.
 *
 * Future quick-time games go inside this card the same way the parry does.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useFightTime } from '../settings'
import { findUnit, type Battle } from '../../battle/battleState'
import type { PendingParry } from '../../battle/parry'
import { terrainAt, type FightScene, type SceneResult, type Terrain } from '../../battle/scenes'
import type { BattleUnit } from '../../battle/units'
import { ParryPrompt } from './ParryPrompt'
import { SceneEffect } from './SceneEffect'
import type { BattleControls } from './useBattleControls'
import { attackRowFor } from '../../sprites/unitSprites'
import { SPRITE_LAYOUT } from '../sprites'

/** Each weapon's attack row (swing, shoot or cast), from layout.json. */
const WEAPON_ROWS: Record<string, string> = Object.fromEntries(SPRITE_LAYOUT.weapons.map((weapon) => [weapon.id, weapon.row]))
import { UnitSprite } from './UnitSprite'

/** When, after the card opens, the attacker reaches the top of its jump (milliseconds at normal speed; the CSS jump matches it). */
export const JUMP_AT_MS = 350
/** How long a card without a parry stays up, at normal speed. */
export const SCENE_MS = 1400
/** How long the attacker's whole jump takes, at normal speed (twice JUMP_AT_MS: up, then back). */
const JUMP_MS = 700

/** The terrain picture used as the card's background. */
const BACKGROUNDS: Record<Terrain, string> = {
  plains: '/art/tiles/grass.svg',
  mountain: '/art/tiles/mountain.svg',
  lake: '/art/tiles/lake.svg',
  forest: '/art/tiles/forest.svg',
}

/** A played-back attack, spell or ability: what happened to each one affected, shown after the jump. */
export function SceneCard({ battle, scene, controls }: { battle: Battle; scene: FightScene; controls: BattleControls }) {
  const jumped = useAfter(JUMP_AT_MS * useFightTime())
  const actor = findUnit(battle, scene.actorId)
  const affected = scene.results.flatMap((result) => {
    const unit = findUnit(battle, result.unitId)
    return unit ? [{ unit, result }] : []
  })
  if (!actor || affected.length === 0) return null
  return (
    <FightStage battle={battle} actor={actor} attackRow={attackRowFor(actor, scene.action, WEAPON_ROWS)} title={`${actor.name} ${scene.action}`} terrain={scene.terrain} controls={controls}>
      {affected.map(({ unit, result }) => (
        <Fighter key={unit.id} battle={battle} unit={unit} role="defender" controls={controls} label={jumped ? resultText(result) : undefined} />
      ))}
      {/* The arrow, spell or slash flying across the card: a see-through layer over it (see SceneEffect.tsx). */}
      <SceneEffect scene={scene} battle={battle} />
    </FightStage>
  )
}

/** What happened to one unit, short enough to sit under its picture. */
function resultText(result: SceneResult): string {
  if (result.change === 'hit') return `-${result.amount}`
  if (result.change === 'heal') return `+${result.amount}`
  if (result.change === 'mp') return `-${result.amount} MP`
  if (result.change === 'shield') return 'Barrier'
  if (result.change === 'haste') return 'Haste'
  return 'Dodged'
}

/** An enemy's attack on an adventurer who can parry: the arrow game starts at the jump. */
export function ParryCard({ battle, parry, controls }: { battle: Battle; parry: PendingParry; controls: BattleControls }) {
  const jumped = useAfter(JUMP_AT_MS * useFightTime())
  const attacker = findUnit(battle, parry.attackerId)
  const defender = findUnit(battle, parry.targetId)
  if (!attacker || !defender) return null
  return (
    <FightStage
      battle={battle}
      actor={attacker}
      attackRow={attackRowFor(attacker, 'attacks', WEAPON_ROWS)}
      title={`${attacker.name} attacks ${defender.name}`}
      terrain={terrainAt(battle.map, defender.tile)}
      controls={controls}
      // The arrow game (and its clock) only starts once the attacker jumps.
      below={jumped && <ParryPrompt parry={parry} onAnswer={controls.answerParry} />}
    >
      <Fighter battle={battle} unit={defender} role="defender" controls={controls} />
    </FightStage>
  )
}

/** The card itself: background, the one acting on the left, the ones affected (children) on the right, and what goes under them. */
function FightStage(props: { battle: Battle; actor: BattleUnit; attackRow: string; title: string; terrain: Terrain; controls: BattleControls; children: ReactNode; below?: ReactNode }) {
  const { battle, actor, attackRow, title, terrain, controls, children, below } = props
  // The one acting plays its attack row once, over the length of its jump.
  const attackMs = JUMP_MS * useFightTime()
  return (
    // The jump's length follows the fight speed setting (see settings.tsx).
    <div className="fight-card" role="dialog" aria-label={title} style={{ '--jump-time': `${JUMP_MS * useFightTime()}ms` } as CSSProperties}>
      <div className="fight-stage" style={{ backgroundImage: `url('${BACKGROUNDS[terrain]}')` }}>
        <Fighter battle={battle} unit={actor} role="attacker" controls={controls} row={attackRow} durationMs={attackMs} />
        <div className="fight-group">{children}</div>
      </div>
      <p className="fight-title">{title}</p>
      {below}
    </div>
  )
}

/**
 * One fighter, with an optional label under it (what happened to it). Each is turned to face
 * the other side: heroes are drawn facing right and enemies facing left, so an enemy on the
 * left or a hero on the right gets mirrored.
 */
function Fighter(props: { battle: Battle; unit: BattleUnit; role: 'attacker' | 'defender'; controls: BattleControls; label?: string; row?: string; durationMs?: number }) {
  const { battle, unit, role, controls, label, row, durationMs } = props
  const facesWrongWay = role === 'attacker' ? unit.side === 'enemy' : unit.side === 'party'
  const partyIndex = battle.units.filter((u) => u.side === 'party').findIndex((u) => u.id === unit.id)
  return (
    <div className={`fighter fighter-${role}`}>
      <div className={facesWrongWay ? 'fighter-body fighter-mirrored' : 'fighter-body'}>
        <UnitSprite unit={unit} partyIndex={partyIndex} gear={controls.gearOf(unit)} row={row} once={row !== undefined} durationMs={durationMs} />
      </div>
      {label && <span className="fighter-label">{label}</span>}
    </div>
  )
}

/** False at first, then true once `ms` milliseconds have passed since the component appeared. */
function useAfter(ms: number): boolean {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), ms)
    return () => clearTimeout(timer)
  }, [ms])
  return done
}
