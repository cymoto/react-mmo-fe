/**
 * The Shipyard's ships in port (see ShipyardPanel.tsx): each with steppers for its
 * sailors and riflemen (taken from, or sent back to, the men waiting in port), how many
 * cannons that crew can fire a turn, and its captain, a hero picked from the roster (or, with
 * no hero, the default captain).
 * The rules are in src/port/portActions.ts and src/port/captains.ts; this only draws them and sends the choices.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { shipNumbersText } from '../../info/shipEntries'
import { canCaptain } from '../../port/captains'
import type { PortShip } from '../../port/port'
import { NavalStepper } from '../info/playground/naval/NavalStepper'
import type { Game } from '../useGame'
import { ShipKindPicture } from './ShipKindPicture'
import { cannonsPerTurnText, crewLimits } from './shipText'

/** The ships in port (ships away on a trade trip aren't here), or a note while there are none. */
export const ShipsInPort = ({ game }: { game: Game }) => {
  const { ships } = game.state.port
  return (
    <>
      <h4 className="port-heading">Ships in port</h4>
      {ships.length === 0 ? (
        <p className="shop-detail">No ships in port. Order one above.</p>
      ) : (
        <ul className="shop-list">
          {ships.map((ship) => (
            <ShipInPortCard key={ship.id} game={game} ship={ship} />
          ))}
        </ul>
      )}
    </>
  )
}

/**
 * Who captains the ship: the default captain (no hero), or one of the heroes who could (on the roster, not your
 * own character, not on a quest, not captaining another ship), and the one captaining it now.
 */
const CaptainPicker = ({ game, ship }: { game: Game; ship: PortShip }) => {
  const { state } = game
  const heroes = state.adventurers.filter((hero) => hero.id === ship.captain || canCaptain(state, hero.id))
  // An empty value stands for no hero, so the default captain (a <select> only holds text).
  const assign = (hero: string) => game.send({ type: 'assignCaptain', ship: ship.id, hero: hero === '' ? null : hero, player: LOCAL_PLAYER })
  return (
    <label className="escort-setting">
      Captain:{' '}
      <select value={ship.captain ?? ''} onChange={(event) => assign(event.target.value)} aria-label={`Captain of ${ship.name}`}>
        <option value="">Default captain (no hero)</option>
        {heroes.map((hero) => (
          <option key={hero.id} value={hero.id}>
            {hero.name}
          </option>
        ))}
      </select>
    </label>
  )
}

/** One ship in port: its picture and name, steppers for its sailors and riflemen, and what that crew can fire. */
const ShipInPortCard = ({ game, ship }: { game: Game; ship: PortShip }) => {
  const most = crewLimits(ship, game.state.port)
  const setAboard = (crew: number, riflemen: number) => game.send({ type: 'crewShip', ship: ship.id, crew, riflemen, player: LOCAL_PLAYER })
  return (
    <li className="shop-card troop-row">
      <ShipKindPicture kind={ship.kind} />
      <div className="troop-row-text">
        <h3>{ship.name}</h3>
        <p className="shop-detail">{shipNumbersText(ship.kind)}</p>
        <p className="shop-detail">{cannonsPerTurnText(ship.kind, ship.crew)}</p>
        {!ship.captain && <p className="shop-detail">No hero aboard: sails with the default captain, who is weaker than a hero.</p>}
      </div>
      <div className="troop-row-buttons">
        <CaptainPicker game={game} ship={ship} />
        <span className="escort-setting">
          Sailors: <NavalStepper value={ship.crew} min={0} max={most.crew} label={`Sailors on ${ship.name}`} onSet={(crew) => setAboard(crew, ship.riflemen)} />
        </span>
        <span className="escort-setting">
          Riflemen: <NavalStepper value={ship.riflemen} min={0} max={most.riflemen} label={`Riflemen on ${ship.name}`} onSet={(riflemen) => setAboard(ship.crew, riflemen)} />
        </span>
      </div>
    </li>
  )
}
