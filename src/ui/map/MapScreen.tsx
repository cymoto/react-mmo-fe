/**
 * The Map tab: the kingdom (a castle in the middle), roads out to five
 * villages, and the convoys travelling the roads.
 *
 * - The first time, it asks the player to name the kingdom.
 * - Above each village is what it makes per second.
 * - Clicking a village opens its panel under the map: build there, set its
 *   stockpile, and see its raid chances.
 * - Convoys roll along the roads; clicking one shows what it carries and when it arrives.
 * - The kingdom's own copper and supplies are shown at the top. A quest
 *   takes all the supplies with it.
 */
import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { SUPPLY_KINDS } from '../../map/resources'
import { findVillage } from '../../map/worldMap'
import { CoinDisplay } from '../CoinDisplay'
import type { Game } from '../useGame'
import { MapBoard } from './MapBoard'
import { ResourceAmounts } from './ResourceIcon'
import { ConvoyPanel, NextConvoys } from './ConvoyPanel'
import { VillagePanel } from './VillagePanel'

export function MapScreen({ game }: { game: Game }) {
  // Which village's panel and which convoy's panel are open. Screen state only (useState), not
  // saved; clicking the same village or convoy again closes it.
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [convoyId, setConvoyId] = useState<string | null>(null)
  const { map } = game.state
  const picked = pickedId ? findVillage(map, pickedId) : undefined
  // A convoy that has arrived (or been robbed) is gone from the list, so its panel closes by itself.
  const convoy = map.convoys.find((c) => c.id === convoyId)
  return (
    <section className="panel" aria-labelledby="map-title">
      <h2 id="map-title">{map.kingdomName ? `Map of ${map.kingdomName}` : 'Map'}</h2>
      {!map.kingdomName && <NameKingdom game={game} />}
      <CoinDisplay copper={game.state.copper} />
      <p className="shop-detail kingdom-supplies">
        In the kingdom:{' '}
        <ResourceAmounts kinds={SUPPLY_KINDS} amounts={(kind) => map.supplies[kind]} />
      </p>
      <MapBoard
        map={map}
        picked={pickedId}
        onPick={(id) => setPickedId(toggleOpen(pickedId, id))}
        onPickConvoy={(id) => setConvoyId(toggleOpen(convoyId, id))}
      />
      {convoy ? <ConvoyPanel convoy={convoy} map={map} onClose={() => setConvoyId(null)} /> : <NextConvoys map={map} />}
      {picked ? <VillagePanel game={game} village={picked} /> : <p className="shop-detail">Click a village to build there or set its stockpile.</p>}
      <MapNews lines={map.log} />
    </section>
  )
}

/** Clicking what's already open closes it (null); clicking anything else opens that instead. */
function toggleOpen(openId: string | null, clicked: string): string | null {
  return clicked === openId ? null : clicked
}

/** Asks for the kingdom's name. The rules trim it and keep it to 30 letters. */
function NameKingdom({ game }: { game: Game }) {
  const [name, setName] = useState('')
  const save = () => game.send({ type: 'nameKingdom', name, player: LOCAL_PLAYER })
  return (
    <form
      className="name-kingdom"
      onSubmit={(event) => {
        // Stop the browser reloading the page, which is what a form does by default.
        event.preventDefault()
        save()
      }}
    >
      <label>
        Name your kingdom: <input value={name} maxLength={30} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="submit" className="buy-button" disabled={!name.trim()}>
        Name it
      </button>
    </form>
  )
}

/** The latest convoys and raids, newest last. */
function MapNews({ lines }: { lines: string[] }) {
  if (lines.length === 0) return null
  return (
    <div className="story-outcome map-news" aria-live="polite">
      {lines.map((line, index) => (
        <p key={`${lines.length}-${index}`}>{line}</p>
      ))}
    </div>
  )
}
