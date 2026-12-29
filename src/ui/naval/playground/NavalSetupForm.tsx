/**
 * The naval playground's setup form: for each side, how many ships, and for each
 * ship its kind and the riflemen and crew on it. Your fleet picks from your port's
 * ships, the enemy's from the pirate ships. Each ship's steppers go only as high as
 * its kind holds (the rule is in naval/setup.ts). Crew work the cannons (fewer crew,
 * fewer cannons fire); riflemen shoot up close and board.
 */
import { MAX_SHIPS_PER_SIDE } from '../../../config/naval'
import { SAILORS_TO_SAIL, SHIP_KINDS, type ShipKind } from '../../../config/port'
import { planKind, planLimits, shipKindsFor, withShipCount, withShipPlan, type NavalSetup, type ShipPlan } from '../../../naval/setup'
import { ENEMY_SHIP_NAMES, PLAYER_SHIP_NAMES, shipName } from '../../../naval/shipNames'
import type { NavalSide } from '../../../naval/ships'
import { NavalStepper } from './NavalStepper'

interface NavalSetupFormProps {
  setup: NavalSetup
  onChange: (setup: NavalSetup) => void
  onPlay: () => void
  onBack: () => void
}

export const NavalSetupForm = ({ setup, onChange, onPlay, onBack }: NavalSetupFormProps) => {
  return (
    <article className="story-card playground">
      <h3>Naval battle</h3>
      <p>
        A practice sea battle: your port’s ships against pirate ships. Pick each ship’s type; it decides how many riflemen and crew fit aboard. Ships sail
        a few tiles and face the way they last sailed. Cannons fire from the sides ({SAILORS_TO_SAIL} sailor steers, each cannon fired takes one more),
        riflemen shoot up close, and a ship alongside can be boarded.
      </p>
      <FleetForm side="player" title="Your fleet" setup={setup} onChange={onChange} />
      <FleetForm side="enemy" title="Enemy fleet" setup={setup} onChange={onChange} />
      <div className="button-row">
        <button type="button" className="buy-button" data-testid="naval-play" onClick={onPlay}>
          Play
        </button>
        <button type="button" className="buy-button" onClick={onBack}>
          Back to land battles
        </button>
      </div>
    </article>
  )
}

/** One side: how many ships, then a row per ship with its kind, riflemen and crew. */
const FleetForm = ({ side, title, setup, onChange }: { side: NavalSide; title: string; setup: NavalSetup; onChange: (setup: NavalSetup) => void }) => {
  const names = side === 'player' ? PLAYER_SHIP_NAMES : ENEMY_SHIP_NAMES
  return (
    <>
      <h4>{title}</h4>
      <p className="playground-row">
        <span className="playground-name">Ships</span>
        <NavalStepper value={setup[side].length} min={1} max={MAX_SHIPS_PER_SIDE} label={`${title}: ships`} onSet={(count) => onChange(withShipCount(setup, side, count))} />
      </p>
      <ul className="playground-list">
        {setup[side].map((plan, index) => (
          <ShipRow key={index} side={side} name={shipName(names, index)} plan={plan} onSet={(next) => onChange(withShipPlan(setup, side, index, next))} />
        ))}
      </ul>
    </>
  )
}

interface ShipRowProps {
  side: NavalSide
  name: string
  plan: ShipPlan
  onSet: (plan: ShipPlan) => void
}

/** One ship's name, kind, riflemen and crew. The steppers stop at what its kind holds. */
const ShipRow = ({ side, name, plan, onSet }: ShipRowProps) => {
  const limits = planLimits(plan, side)
  return (
    <li className="playground-row naval-setup-ship">
      <span className="playground-name">{name}</span>
      <ShipKindPicker side={side} label={`${name}: type`} value={planKind(plan, side)} onPick={(kind) => onSet({ ...plan, kind })} />
      {/* The two steppers sit in one group that never wraps, so riflemen and crew stay side by side on one line. */}
      <span className="naval-setup-counts">
        <span className="shop-detail">Riflemen</span>
        <NavalStepper value={plan.riflemen} min={0} max={limits.riflemen} label={`${name}: riflemen`} onSet={(riflemen) => onSet({ ...plan, riflemen })} />
        <span className="shop-detail">Crew</span>
        <NavalStepper value={plan.crew} min={0} max={limits.crew} label={`${name}: crew`} onSet={(crew) => onSet({ ...plan, crew })} />
      </span>
    </li>
  )
}

/** A drop-down of the kinds of ship that side sails. A <select> only holds text, so the picked text is turned back into a kind id. */
const ShipKindPicker = ({ side, label, value, onPick }: { side: NavalSide; label: string; value: ShipKind; onPick: (kind: ShipKind) => void }) => {
  return (
    <select value={value} aria-label={label} onChange={(event) => onPick(event.target.value as ShipKind)}>
      {shipKindsFor(side).map((kind) => (
        <option key={kind} value={kind}>
          {SHIP_KINDS[kind].name}
        </option>
      ))}
    </select>
  )
}
