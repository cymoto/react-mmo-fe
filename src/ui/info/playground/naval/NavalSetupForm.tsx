/**
 * The naval playground's setup form: first the scenario (a battle on the open sea, or a pirate
 * raid on your port's beach wall with every wall cannon it can hold), then for each side, how many ships, and for each
 * ship its kind and the riflemen and crew on it. Your fleet picks from your port's
 * ships, the enemy's from the pirate ships. Each ship's steppers go only as high as
 * its kind holds (the rule is in naval/playground.ts). Crew work the cannons (fewer crew,
 * fewer cannons fire); riflemen shoot up close and board.
 */
import { MAX_SHIPS_PER_SIDE, PLAYGROUND_RAID_WALL_CANNONS } from '../../../../config/naval'
import { SAILORS_TO_SAIL, SHIP_KINDS, type ShipKind } from '../../../../config/port'
import { planKind, planLimits, shipKindsFor, withScenario, withShipCount, withShipPlan, type NavalScenario, type NavalSetup, type ShipPlan } from '../../../../naval/playground'
import { ENEMY_SHIP_NAMES, PLAYER_SHIP_NAMES, shipName } from '../../../../naval/shipNames'
import type { NavalSide } from '../../../../naval/ships'
import { classNames } from '../../../shared/classNames'
import { NavalStepper } from './NavalStepper'

interface NavalSetupFormProps {
  setup: NavalSetup
  onChange: (setup: NavalSetup) => void
  onPlay: () => void
  onBack: () => void
}

/**
 * Laid out like the land playground's form, to use a wide screen: a bar across the top with
 * what both sides share (the scenario, Play and Back), what the battle is, then two columns side
 * by side, your ships on the left and the pirates on the right, where each side starts at sea.
 * On a narrow phone screen the columns stack, your ships first (the CSS is in info.css).
 */
export const NavalSetupForm = ({ setup, onChange, onPlay, onBack }: NavalSetupFormProps) => {
  const raid = setup.scenario === 'raid'
  return (
    <article className="story-card playground playground-setup">
      <h3>Naval battle</h3>
      <SharedBar setup={setup} onChange={onChange} onPlay={onPlay} onBack={onBack} />
      {raid && (
        <p>
          Pirates raid your port. Your beach wall runs down the left edge with {PLAYGROUND_RAID_WALL_CANNONS} wall cannons, the most it holds, and your
          ships wait just off the wall.
        </p>
      )}
      <p>
        A practice sea battle: your port’s ships against pirate ships. Pick each ship’s type; it decides how many riflemen and crew fit aboard. Ships sail
        a few tiles and face the way they last sailed. Cannons fire from the sides ({SAILORS_TO_SAIL} sailor steers, each cannon fired takes one more),
        riflemen shoot up close, and a ship alongside can be boarded.
      </p>
      <div className="playground-sides">
        <section className="playground-side" aria-label="Your side">
          <FleetForm side="player" title={raid ? 'Your ships in port' : 'Your fleet'} setup={setup} onChange={onChange} />
        </section>
        <section className="playground-side playground-side-enemy" aria-label="Enemies">
          <FleetForm side="enemy" title={raid ? 'Pirate raiders' : 'Enemy fleet'} setup={setup} onChange={onChange} />
        </section>
      </div>
    </article>
  )
}

/** The bar across the top, for both sides: the scenario buttons, Play, and the way back to the land playground. */
const SharedBar = ({ setup, onChange, onPlay, onBack }: NavalSetupFormProps) => {
  return (
    <div className="playground-shared">
      <ScenarioPicker scenario={setup.scenario ?? 'sea'} onPick={(scenario) => onChange(withScenario(setup, scenario))} />
      <div className="button-row">
        <button type="button" className="buy-button" data-testid="naval-play" onClick={onPlay}>
          Play
        </button>
        <button type="button" className="buy-button" onClick={onBack}>
          Back to land battles
        </button>
      </div>
    </div>
  )
}

/** The two practice battles, as the buttons show them. */
const SCENARIOS: { id: NavalScenario; label: string }[] = [
  { id: 'sea', label: 'Open sea' },
  { id: 'raid', label: 'Port raid' },
]

/** A row of buttons for the scenario; the picked one is lit (like the land playground's map buttons). */
const ScenarioPicker = ({ scenario, onPick }: { scenario: NavalScenario; onPick: (scenario: NavalScenario) => void }) => {
  return (
    <div className="button-row" role="group" aria-label="Scenario">
      {SCENARIOS.map(({ id, label }) => (
        <button key={id} type="button" className={classNames('small-button', id === scenario && 'small-button-on')} data-testid={`naval-scenario-${id}`} onClick={() => onPick(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** One side: how many ships, then a row per ship with its kind, riflemen and crew. */
const FleetForm = ({ side, title, setup, onChange }: { side: NavalSide; title: string; setup: NavalSetup; onChange: (setup: NavalSetup) => void }) => {
  const names = side === 'player' ? PLAYER_SHIP_NAMES : ENEMY_SHIP_NAMES
  return (
    <>
      <h4 className="playground-side-title">{title}</h4>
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
