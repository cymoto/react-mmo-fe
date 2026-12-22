/**
 * The fight card: pops up over the board for every normal attack.
 *
 * The attacker stands on the left and the defender on the right, over a
 * background made from the terrain of the defender's tile. The attacker
 * jumps in (a CSS animation), and at the jump either:
 * - the parry arrow game starts, when the defender is an adventurer who can
 *   parry (the enemy turn waits for the answer), or
 * - the card says how it went ("Hit for 5" or "Dodged"), then closes.
 *
 * Future quick-time games go inside this card the same way the parry does.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { findUnit, type Battle } from '../../battle/battleState'
import type { PendingParry } from '../../battle/parry'
import { terrainAt, type FightScene, type Terrain } from '../../battle/scenes'
import type { BattleUnit } from '../../battle/units'
import { ParryPrompt } from './ParryPrompt'
import type { BattleControls } from './useBattleControls'
import { UnitSprite } from './UnitSprite'

/** When, after the card opens, the attacker reaches the top of its jump (milliseconds; the CSS jump matches it). */
export const JUMP_AT_MS = 350
/** How long a card without a parry stays up. */
export const SCENE_MS = 1400

/** The terrain picture used as the card's background. */
const BACKGROUNDS: Record<Terrain, string> = {
  plains: '/art/tiles/grass.svg',
  mountain: '/art/tiles/mountain.svg',
  lake: '/art/tiles/lake.svg',
}

/** A played-back attack: how it went, shown after the jump. */
export function SceneCard({ battle, scene, controls }: { battle: Battle; scene: FightScene; controls: BattleControls }) {
  const jumped = useAfter(JUMP_AT_MS)
  const attacker = findUnit(battle, scene.attackerId)
  const defender = findUnit(battle, scene.defenderId)
  if (!attacker || !defender) return null
  return (
    <FightStage battle={battle} attacker={attacker} defender={defender} terrain={scene.terrain} controls={controls}>
      {jumped && <p className="fight-result">{scene.outcome === 'dodge' ? `${defender.name} dodges!` : `Hit for ${scene.damage}`}</p>}
    </FightStage>
  )
}

/** An enemy's attack on an adventurer who can parry: the arrow game starts at the jump. */
export function ParryCard({ battle, parry, controls }: { battle: Battle; parry: PendingParry; controls: BattleControls }) {
  const jumped = useAfter(JUMP_AT_MS)
  const attacker = findUnit(battle, parry.attackerId)
  const defender = findUnit(battle, parry.targetId)
  if (!attacker || !defender) return null
  return (
    <FightStage battle={battle} attacker={attacker} defender={defender} terrain={terrainAt(battle.map, defender.tile)} controls={controls}>
      {/* The arrow game (and its clock) only starts once the attacker jumps. */}
      {jumped && <ParryPrompt parry={parry} onAnswer={controls.answerParry} />}
    </FightStage>
  )
}

/** The card itself: background, the two fighters, and whatever goes under them. */
function FightStage(props: { battle: Battle; attacker: BattleUnit; defender: BattleUnit; terrain: Terrain; controls: BattleControls; children: ReactNode }) {
  const { battle, attacker, defender, terrain, controls, children } = props
  return (
    <div className="fight-card" role="dialog" aria-label={`${attacker.name} attacks ${defender.name}`}>
      <div className="fight-stage" style={{ backgroundImage: `url('${BACKGROUNDS[terrain]}')` }}>
        <Fighter battle={battle} unit={attacker} role="attacker" controls={controls} />
        <Fighter battle={battle} unit={defender} role="defender" controls={controls} />
      </div>
      <p className="fight-title">
        {attacker.name} attacks {defender.name}
      </p>
      {children}
    </div>
  )
}

/**
 * One fighter. Each is turned to face the other: heroes are drawn facing right and
 * enemies facing left, so an enemy on the left or a hero on the right gets mirrored.
 */
function Fighter({ battle, unit, role, controls }: { battle: Battle; unit: BattleUnit; role: 'attacker' | 'defender'; controls: BattleControls }) {
  const facesWrongWay = role === 'attacker' ? unit.side === 'enemy' : unit.side === 'party'
  const partyIndex = battle.units.filter((u) => u.side === 'party').findIndex((u) => u.id === unit.id)
  return (
    <div className={`fighter fighter-${role}`}>
      <div className={facesWrongWay ? 'fighter-body fighter-mirrored' : 'fighter-body'}>
        <UnitSprite unit={unit} partyIndex={partyIndex} gear={controls.gearOf(unit)} />
      </div>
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
