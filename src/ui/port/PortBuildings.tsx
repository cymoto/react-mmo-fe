/**
 * The port's buildings: the Shipyard and the Merchant Corps (one of each, with
 * a Build button until it's built), and the wall cannons on the beach wall
 * (one a row of the sea battle's map, at most).
 */
import { SEA_ROWS } from '../../config/naval'
import { PORT_BUILDINGS, WALL_CANNON_PRICE, type PortBuildingKind } from '../../config/port'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { ReasonNote } from '../shared/ReasonNote'
import { disabledFor } from '../shared/text/disabledFor'
import type { Game } from '../useGame'
import { NAVAL_ART } from '../naval/board/navalArt'
import { buildingBlockedReason, wallCannonBlockedReason } from './portButtons'

/** What each port building does, in a line. */
const BUILDING_BLURBS: Record<PortBuildingKind, string> = {
  shipyard: 'Builds ships and hires sailors and riflemen.',
  merchantCorps: 'Sends trade trips to other kingdoms.',
}

/** The kinds of port building, in the order the panel lists them. */
const PORT_BUILDING_KINDS = Object.keys(PORT_BUILDINGS) as PortBuildingKind[]

export const PortBuildings = ({ game }: { game: Game }) => {
  return (
    <ul className="shop-list">
      {PORT_BUILDING_KINDS.map((kind) => (
        <PortBuildingCard key={kind} game={game} kind={kind} />
      ))}
      <WallCannonCard game={game} />
    </ul>
  )
}

/** One port building: what it does, and its price and Build button (or "Built"). */
const PortBuildingCard = ({ game, kind }: { game: Game; kind: PortBuildingKind }) => {
  const built = game.state.port.buildings[kind]
  const reason = buildingBlockedReason(game.state, kind)
  const build = () => game.send({ type: 'buildPortBuilding', building: kind, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <div>
        <h3>{PORT_BUILDINGS[kind].name}</h3>
        <p className="shop-detail">{BUILDING_BLURBS[kind]}</p>
        {built ? <p className="shop-detail">Built.</p> : <p className="shop-detail">Price: <strong>{formatMoney(PORT_BUILDINGS[kind].price)}</strong></p>}
      </div>
      {!built && (
        <div className="troop-row-buttons">
          <button type="button" className="buy-button" onClick={build} {...disabledFor(reason)}>
            Build
          </button>
          <ReasonNote reason={reason} />
        </div>
      )}
    </li>
  )
}

/** The wall cannons: how many of the most, their price, and Build. */
const WallCannonCard = ({ game }: { game: Game }) => {
  const reason = wallCannonBlockedReason(game.state)
  const build = () => game.send({ type: 'buildWallCannon', player: LOCAL_PLAYER })
  return (
    <li className="shop-card troop-row">
      <img className="port-ship-art" src={NAVAL_ART.wallCannon} alt="" />
      <div className="troop-row-text">
        <h3>Wall cannons</h3>
        <p className="shop-detail">
          {game.state.port.wallCannons} of {SEA_ROWS} on the beach wall. They fire on pirates who raid the port.
        </p>
        <p className="shop-detail">
          Price: <strong>{formatMoney(WALL_CANNON_PRICE)}</strong> each
        </p>
      </div>
      <div className="troop-row-buttons">
        <button type="button" className="buy-button" onClick={build} {...disabledFor(reason)}>
          Build
        </button>
        <ReasonNote reason={reason} />
      </div>
    </li>
  )
}
