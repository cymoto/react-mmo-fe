/**
 * The Port panel, opened by clicking the port town on the Map's shore:
 * - a red warning while pirates wait to be fought,
 * - its buildings (Shipyard, Merchant Corps) and wall cannons,
 * - the Shipyard's and the Merchant Corps' own panels, once built,
 * - its stockpile (what trade trips brought back) with "Ship to the kingdom",
 * - the latest port news.
 * The port's rules live in src/port/, its numbers in src/config/port.ts.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { isEmpty } from '../../map/resources'
import { CarriedAmounts } from '../map/HeldAmounts'
import { ReasonNote } from '../shared/ReasonNote'
import { disabledFor } from '../shared/text/disabledFor'
import type { Game } from '../useGame'
import { MerchantCorpsPanel } from './MerchantCorpsPanel'
import { PortBuildings } from './PortBuildings'
import { stockpileBlockedReason } from './portButtons'
import { ShipyardPanel } from './ShipyardPanel'
import '../naval/naval.css'
import './port.css'

export const PortPanel = ({ game }: { game: Game }) => {
  const { port } = game.state
  return (
    <div className="village-panel">
      <h3>Port</h3>
      {port.fights.length > 0 && <p className="under-attack">Pirates wait to be fought: open your Mail.</p>}
      <PortBuildings game={game} />
      {port.buildings.shipyard && <ShipyardPanel game={game} />}
      {port.buildings.merchantCorps && <MerchantCorpsPanel game={game} />}
      <PortStockpile game={game} />
      <PortNews lines={port.log} />
    </div>
  )
}

/** What trade trips brought back, waiting at the port, and the button that ships it home. */
const PortStockpile = ({ game }: { game: Game }) => {
  const { port } = game.state
  const reason = stockpileBlockedReason(port)
  const shipHome = () => game.send({ type: 'shipStockpileHome', player: LOCAL_PLAYER })
  return (
    <section className="garrison-panel" aria-label="Port stockpile">
      <h3>Stockpile</h3>
      <p className="shop-detail">
        {isEmpty(port.stockpile) ? 'Empty.' : <CarriedAmounts load={port.stockpile} />} Pirates raiding the port go after it.
      </p>
      <div className="button-row">
        <button type="button" className="buy-button" onClick={shipHome} {...disabledFor(reason)}>
          Ship to the kingdom
        </button>
        <ReasonNote reason={reason} />
      </div>
    </section>
  )
}

/** The port's latest news, newest last (like the map's). */
const PortNews = ({ lines }: { lines: string[] }) => {
  if (lines.length === 0) return null
  return (
    <div className="story-outcome map-news" aria-live="polite">
      {lines.map((line, index) => (
        <p key={`${lines.length}-${index}`}>{line}</p>
      ))}
    </div>
  )
}
