/**
 * The Map tab: the kingdom (a castle in the middle), roads out to five
 * villages, and the convoys travelling the roads.
 *
 * - The first time, it asks the player to name the kingdom.
 * - Above each village is what it makes per second.
 * - Clicking a village opens its panel under the map: build there, set its
 *   stockpile, and see its raid chances.
 * - The port town sits on the shore at the left. Clicking it opens the Port
 *   panel: its buildings, ships, trade trips and stockpile (see ui/port/).
 * - Convoys roll along the roads; clicking one shows what it carries and when it arrives.
 * - The kingdom's own copper and supplies are shown at the top. A quest
 *   takes all the supplies with it.
 */
import { useState, type FormEvent } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { KINGDOM_NAME_MAX } from '../../map/mapActions'
import { findVillage } from '../../map/worldMap'
import { CoinDisplay } from '../shared/CoinDisplay'
import { toggleOpen } from '../shared/toggleOpen'
import type { Game } from '../useGame'
import { SupplyAmounts } from './HeldAmounts'
import { MapBoard, PORT_PICK_ID } from './MapBoard'
import { PortPanel } from '../port/PortPanel'
import { villageUpkeep } from './text/garrisonText'
import { ConvoyPanel, NextConvoys } from './ConvoyPanel'
import { VillagePanel } from './VillagePanel'

export const MapScreen = ({ game }: { game: Game }) => {
  // Which village's panel and which convoy's panel are open. Screen state only (useState), not
  // saved; clicking the same village or convoy again closes it.
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [convoyId, setConvoyId] = useState<string | null>(null)
  const { map } = game.state
  // A convoy that has arrived (or been robbed) is gone from the list, so its panel closes by itself.
  const convoy = map.convoys.find((each) => each.id === convoyId)
  return (
    <section className="panel" aria-labelledby="map-title">
      <h2 id="map-title">{map.kingdomName ? `Map of ${map.kingdomName}` : 'Map'}</h2>
      {!map.kingdomName && <NameKingdom game={game} />}
      <CoinDisplay copper={game.state.copper} />
      <p className="shop-detail kingdom-supplies">
        In the kingdom: <SupplyAmounts supplies={map.supplies} />
      </p>
      <MapBoard
        map={map}
        picked={pickedId}
        onPick={(id) => setPickedId(toggleOpen(pickedId, id))}
        onPickConvoy={(id) => setConvoyId(toggleOpen(convoyId, id))}
        upkeepOf={(id) => villageUpkeep(game.state, id)}
        portNeedsYou={game.state.port.fights.length > 0}
      />
      {convoy ? <ConvoyPanel convoy={convoy} map={map} onClose={() => setConvoyId(null)} /> : <NextConvoys map={map} />}
      <PickedPanel game={game} pickedId={pickedId} />
      <MapNews lines={map.log} />
    </section>
  )
}

/** The open panel under the map: the port's, a village's, or a hint to click one. */
const PickedPanel = ({ game, pickedId }: { game: Game; pickedId: string | null }) => {
  if (pickedId === PORT_PICK_ID) return <PortPanel game={game} />
  const village = pickedId ? findVillage(game.state.map, pickedId) : undefined
  return village ? <VillagePanel game={game} village={village} /> : <p className="shop-detail">Click a village to build there or set its stockpile, or the port to build ships and trade.</p>
}

/** Asks for the kingdom's name. The box takes as many letters as the rules keep (they trim it too). */
const NameKingdom = ({ game }: { game: Game }) => {
  const [name, setName] = useState('')
  const save = (event: FormEvent) => {
    // Stop the browser reloading the page, which is what a form does by default.
    event.preventDefault()
    game.send({ type: 'nameKingdom', name, player: LOCAL_PLAYER })
  }
  return (
    <form className="name-kingdom" onSubmit={save}>
      <label>
        Name your kingdom: <input value={name} maxLength={KINGDOM_NAME_MAX} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="submit" className="buy-button" disabled={!name.trim()}>
        Name it
      </button>
    </form>
  )
}

/** The latest convoys and raids, newest last. */
const MapNews = ({ lines }: { lines: string[] }) => {
  if (lines.length === 0) return null
  return (
    <div className="story-outcome map-news" aria-live="polite">
      {lines.map((line, index) => (
        <p key={`${lines.length}-${index}`}>{line}</p>
      ))}
    </div>
  )
}
