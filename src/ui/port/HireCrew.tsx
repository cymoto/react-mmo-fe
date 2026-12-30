/**
 * The Shipyard's crew hiring (see ShipyardPanel.tsx): how many sailors and riflemen
 * wait in port, and a row for each with its price, a stepper for how many and Hire.
 * The rules are in src/port/portActions.ts; this only draws them and sends the choice.
 */
import { useState } from 'react'
import { SAILOR_PRICE, SAILORS_TO_SAIL, SEA_RIFLEMAN_PRICE } from '../../config/port'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { NavalStepper } from '../info/playground/naval/NavalStepper'
import { ReasonNote } from '../shared/ReasonNote'
import { disabledFor } from '../shared/text/disabledFor'
import type { Game } from '../useGame'
import { hireBlockedReason, hirePrice, type CrewRole } from './portButtons'

/** The most of one role the hire stepper goes up to in one go. */
const MOST_HIRED_AT_ONCE = 99

/** Hiring sailors and riflemen: how many wait in port, the price each, and a Hire row for each. */
export const HireCrew = ({ game }: { game: Game }) => {
  const { sailors, riflemen } = game.state.port
  return (
    <>
      <h4 className="port-heading">Hire crew</h4>
      <p className="shop-detail">
        Waiting in port: <strong>{sailors}</strong> sailors and <strong>{riflemen}</strong> riflemen. A ship needs {SAILORS_TO_SAIL} sailor to sail and 1 more for each cannon it fires a turn.
      </p>
      <HireRow game={game} role="sailor" label="Sailors" price={SAILOR_PRICE} />
      <HireRow game={game} role="rifleman" label="Riflemen" price={SEA_RIFLEMAN_PRICE} />
    </>
  )
}

/** One role to hire: its price each, a stepper for how many, and Hire (greyed out with the reason when the player can't). */
const HireRow = ({ game, role, label, price }: { game: Game; role: CrewRole; label: string; price: number }) => {
  // How many to hire next: screen state only (useState), not saved.
  const [count, setCount] = useState(1)
  const reason = hireBlockedReason(game.state, role, count)
  const hire = () => game.send({ type: 'hirePortCrew', role, count, player: LOCAL_PLAYER })
  return (
    <div className="button-row port-hire-row">
      <span>
        {label} ({formatMoney(price)} each):
      </span>
      <NavalStepper value={count} min={1} max={MOST_HIRED_AT_ONCE} label={`${label} to hire`} onSet={setCount} />
      <button type="button" className="small-button" onClick={hire} {...disabledFor(reason)}>
        Hire for {formatMoney(hirePrice(role, count))}
      </button>
      <ReasonNote reason={reason} />
    </div>
  )
}
