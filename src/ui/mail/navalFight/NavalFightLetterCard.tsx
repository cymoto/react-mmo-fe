/**
 * A letter about a naval fight in the Mail (pirates stopped a trade trip at sea,
 * or are raiding the port; see src/port/navalFights.ts): the pirates, what's at
 * stake, and a Fight button that starts the sea battle. The Mail screen then
 * shows the battle (see NavalFightBattle.tsx).
 */
import { LOCAL_PLAYER } from '../../../core/actions'
import type { NavalFightLetter } from '../../../mail/navalFightLetters'
import { hasCaptain } from '../../../port/captains'
import { findNavalFight, navalFightInBattle, type NavalFight } from '../../../port/navalFights'
import { shipNames } from '../../../port/port'
import { findTrip } from '../../../port/tradeTrips'
import { CarriedAmounts } from '../../map/HeldAmounts'
import type { Game } from '../../useGame'
import { pirateFleetText } from './navalFightText'

export function NavalFightLetterCard({ letter, game }: { letter: NavalFightLetter; game: Game }) {
  const { state, send } = game
  const fight = findNavalFight(state.port.fights, letter.fight)
  // A letter whose fight is gone would be cleared by the rules; draw nothing just in case.
  if (!fight) return null
  const fightIt = () => send({ type: 'startNavalFight', fight: fight.id, player: LOCAL_PLAYER })
  // Only one naval battle runs at a time, so another one's battle greys this button out.
  const anotherBattle = navalFightInBattle(state.port.fights) !== undefined
  return (
    <li className="shop-card">
      <div>
        <h3 className="under-attack">{letter.title}</h3>
        <p className="shop-detail">Pirates: {pirateFleetText(fight.pirates)}</p>
        {fight.kind === 'seaFight' ? <SeaFightStakes fight={fight} game={game} /> : <RaidStakes game={game} />}
      </div>
      <button type="button" className="buy-button" onClick={fightIt} disabled={anotherBattle}>
        {anotherBattle ? 'Another battle is on' : 'Fight'}
      </button>
    </li>
  )
}

/** A trip stopped at sea: its ships fight, and losing gives its cargo to the pirates. */
function SeaFightStakes({ fight, game }: { fight: NavalFight; game: Game }) {
  const trip = fight.trip === null ? undefined : findTrip(game.state.port.trips, fight.trip)
  if (!trip) return null
  return (
    <>
      <p className="shop-detail">Your ships: {shipNames(trip.ships)}</p>
      <p className="shop-detail">
        The trip waits at sea until you fight. Lose, and pirates take its cargo: <CarriedAmounts load={trip.cargo} />
      </p>
    </>
  )
}

/** A raid on the port: the ships in port with a captain and the wall cannons defend, and losing gives the stockpile to the pirates. */
function RaidStakes({ game }: { game: Game }) {
  const { ships, wallCannons, stockpile } = game.state.port
  // Only ships with a captain go out to fight a raid (see port/captains.ts); the rest stay in port.
  const defenders = ships.filter(hasCaptain).length
  return (
    <>
      <p className="shop-detail">
        Defending: {defenders} captained ships in port and {wallCannons} wall cannons.
      </p>
      <p className="shop-detail">
        Lose, and pirates take the port’s stockpile: <CarriedAmounts load={stockpile} />
      </p>
    </>
  )
}
