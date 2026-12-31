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
import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { Terrain } from '../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../battle/units'
import { useFightTime } from '../../settings/settings'
import { BarrierShield } from '../effects/BarrierShield'
import { partyIndexOf } from '../board/unitLook'
import { backgroundFor, fighterBodyClass, fighterClass, type FighterRole } from './fightCardLook'
import { JUMP_MS } from './fightTimings'
import { smashTimes } from './hammerSmash'
import type { BattleControls } from '../controls/useBattleControls'
import { useHammerSmash } from './useHammerSmash'
import { UnitSprite } from '../units/UnitSprite'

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
  /** True when the one acting smashes with a great hammer: its own long windup and slam replace the hop (see hammerSmash.ts). */
  smash?: boolean
  /** Drawn over the one acting and moving with them (the picture of an item they use, see ItemOverHead.tsx). */
  actorOverlay?: ReactNode
}

/** The card itself: background, the one acting on the left, the ones affected (children) on the right, and what goes under them. */
export const FightStage = ({ battle, actor, attackRow, title, terrain, controls, children, below, actorLabel, stayPut = false, actorKey = 0, onPress, smash = false, actorOverlay }: FightStageProps) => {
  // The jump, and the one acting's attack row (played once over it), follow the fight speed setting (see settings.tsx).
  const time = useFightTime()
  const jumpMs = JUMP_MS * time
  // A smash plays its attack row over its own, longer motion instead of over the jump.
  const actingMs = smash ? smashTimes().totalMs * time : jumpMs
  // A ref is a box React fills with the real page element once it's drawn, so the smash can animate it.
  const stage = useRef<HTMLDivElement>(null)
  useHammerSmash(stage, { active: smash, time })
  return (
    // --jump-time is a CSS variable: the fight-jump animation in fightCard.css reads its length from it.
    <div className="fight-card" data-testid="fight-card" role="dialog" aria-label={title} style={{ '--jump-time': `${jumpMs}ms` } as CSSProperties} onPointerDown={onPress && mainButtonOnly(onPress)}>
      <div ref={stage} className="fight-stage" style={{ backgroundImage: `url('${backgroundFor(terrain)}')` }}>
        <Fighter key={actorKey} battle={battle} unit={actor} role="attacker" controls={controls} row={attackRow} durationMs={actingMs} label={actorLabel} stayPut={stayPut} smash={smash} overlay={actorOverlay} />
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
const mainButtonOnly = (press: () => void) => {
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
  /** Extra style for the fighter's box (the aiming card slides a moving target about with it). */
  style?: CSSProperties
  /** True for one smashing with a great hammer: its motion is played by useHammerSmash instead of the hop. */
  smash?: boolean
  /** True for Penelope taking a hit for the ally she guards: she leaps in front of them (fight-guard-leap in fightCard.css). */
  leapIn?: boolean
  /** True for the ally Penelope took the hit for, standing behind her: no effect flies at them. */
  bystander?: boolean
}

/**
 * One fighter, with an optional label under it (what happened to it). Each is turned to face
 * the other side (see facesWrongWay in fightCardLook.ts). The classes fighter-attacker and fighter-defender are how
 * SceneEffect.tsx finds where the fighters stand, so they must stay.
 */
export const Fighter = ({ battle, unit, role, controls, label, row, durationMs, stayPut = false, overlay, style, smash = false, leapIn = false, bystander = false }: FighterProps) => {
  return (
    <div className={fighterClass(role, stayPut, smash, leapIn, bystander)} style={style}>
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
