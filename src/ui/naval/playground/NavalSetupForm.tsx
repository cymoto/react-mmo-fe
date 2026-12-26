/**
 * The naval playground's setup form: for each side, how many ships, and the
 * riflemen and crew on each ship. Crew work the cannons (fewer crew, fewer
 * cannons fire); riflemen shoot up close and board.
 */
import { DEFAULT_SHIP_KIND, MAX_CREW, MAX_RIFLEMEN, MAX_SHIPS_PER_SIDE } from '../../../config/naval'
import { SAILORS_TO_SAIL, SHIP_KINDS } from '../../../config/port'
import { withShipCount, withShipPlan, type NavalSetup, type ShipPlan } from '../../../naval/setup'
import { ENEMY_SHIP_NAMES, PLAYER_SHIP_NAMES, shipName } from '../../../naval/shipNames'
import type { NavalSide } from '../../../naval/ships'
import { NavalStepper } from './NavalStepper'

interface NavalSetupFormProps {
  setup: NavalSetup
  onChange: (setup: NavalSetup) => void
  onPlay: () => void
  onBack: () => void
}

export function NavalSetupForm({ setup, onChange, onPlay, onBack }: NavalSetupFormProps) {
  return (
    <article className="story-card playground">
      <h3>Naval battle</h3>
      <p>
        A practice sea battle: your {SHIP_KINDS[DEFAULT_SHIP_KIND.player].name}s against their {SHIP_KINDS[DEFAULT_SHIP_KIND.enemy].name}s. Ships sail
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

/** One side: how many ships, then a row per ship with its riflemen and crew. */
function FleetForm({ side, title, setup, onChange }: { side: NavalSide; title: string; setup: NavalSetup; onChange: (setup: NavalSetup) => void }) {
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
          <ShipRow key={index} name={shipName(names, index)} plan={plan} onSet={(next) => onChange(withShipPlan(setup, side, index, next))} />
        ))}
      </ul>
    </>
  )
}

/** One ship's name, riflemen and crew. */
function ShipRow({ name, plan, onSet }: { name: string; plan: ShipPlan; onSet: (plan: ShipPlan) => void }) {
  return (
    <li className="playground-row naval-setup-ship">
      <span className="playground-name">{name}</span>
      <span className="shop-detail">Riflemen</span>
      <NavalStepper value={plan.riflemen} min={0} max={MAX_RIFLEMEN} label={`${name}: riflemen`} onSet={(riflemen) => onSet({ ...plan, riflemen })} />
      <span className="shop-detail">Crew</span>
      <NavalStepper value={plan.crew} min={0} max={MAX_CREW} label={`${name}: crew`} onSet={(crew) => onSet({ ...plan, crew })} />
    </li>
  )
}
