/**
 * The stage every fight card is built from: the ground behind, the one
 * acting on the left, everyone it affects grouped on the right, a title, and
 * whatever the card puts under them (the parry arrows, the casting steps, the
 * aiming hint).
 *
 * The cards that use it: SceneCard and ParryCard (FightCard.tsx), the casting
 * card (CastCard.tsx), the aiming card (AimCard.tsx) and the strike card (StrikeCard.tsx).
 * The plain parts (background, facing) are in fightCardLook.ts.
 */
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import type { Battle } from '../../battle/battleState'
import type { Terrain } from '../../battle/scenes'
import type { BattleUnit } from '../../battle/units'
import { useFightTime } from '../settings'
import { BarrierShield } from './BarrierShield'
import { partyIndexOf } from './boardLook'
import { backgroundFor, fighterBodyClass, fighterClass, type FighterRole } from './fightCardLook'
import { JUMP_MS } from './fightTimings'
import type { BattleControls } from './useBattleControls'
import { UnitSprite } from './UnitSprite'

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
export function FightStage({ battle, actor, attackRow, title, terrain, controls, children, below, actorLabel, stayPut = false, actorKey = 0, onPress }: FightStageProps) {
  // The jump, and the one acting's attack row (played once over it), follow the fight speed setting (see settings.tsx).
  const jumpMs = JUMP_MS * useFightTime()
  return (
    // --jump-time is a CSS variable: the fight-jump animation in index.css reads its length from it.
    <div className="fight-card" role="dialog" aria-label={title} style={{ '--jump-time': `${jumpMs}ms` } as CSSProperties} onPointerDown={onPress && mainButtonOnly(onPress)}>
      <div className="fight-stage" style={{ backgroundImage: `url('${backgroundFor(terrain)}')` }}>
        <Fighter key={actorKey} battle={battle} unit={actor} role="attacker" controls={controls} row={attackRow} durationMs={jumpMs} label={actorLabel} stayPut={stayPut} />
        <div className="fight-group">{children}</div>
      </div>
      <p className="fight-title">{title}</p>
      {below}
    </div>
  )
}

/**
 * A pointer-down handler that calls `press` for the main button only (button 0, which a finger
 * is too), so a right-click doesn't count. Pointer-down fires the moment a mouse button or finger
 * goes down (a click waits for it to come back up), which matters for timing.
 */
function mainButtonOnly(press: () => void) {
  return (event: PointerEvent) => event.button === 0 && press()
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
  /** Extra style for the fighter's box (the aiming card slides a swaying target about with it). */
  style?: CSSProperties
}

/**
 * One fighter, with an optional label under it (what happened to it). Each is turned to face
 * the other side (see facesWrongWay in fightCardLook.ts). The classes fighter-attacker and fighter-defender are how
 * SceneEffect.tsx finds where the fighters stand, so they must stay.
 */
export function Fighter({ battle, unit, role, controls, label, row, durationMs, stayPut = false, overlay, style }: FighterProps) {
  return (
    <div className={fighterClass(role, stayPut)} style={style}>
      <div className={fighterBodyClass(role, unit)}>
        <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} row={row} once={row !== undefined} durationMs={durationMs} />
      </div>
      {/* The see-through Barrier shield, if this fighter's Barrier is up. */}
      <BarrierShield unit={unit} />
      {overlay}
      {label && <span className="fighter-label">{label}</span>}
    </div>
  )
}
