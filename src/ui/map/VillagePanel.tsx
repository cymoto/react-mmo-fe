/**
 * The panel for the village the player clicked: what it has stored, its
 * buildings (with a Build button for each), its garrison (once built), its
 * stockpile, its raid chances, and any festival, sickness or grateful mood going on.
 */
import { useState } from 'react'
import { BUILDINGS } from '../../config/buildings'
import { CONVOY_MIN_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../config/map'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatCoins } from '../../economy/coins'
import { isUnderAttack } from '../../map/fights'
import { garrisonLevel, hasGarrison } from '../../map/garrison'
import { roadRaidChance, villageRaidChance } from '../../map/raids'
import { BUILDING_KINDS, RESOURCE_KINDS, RESOURCE_LABELS, type BuildingKind, type ResourceKind } from '../../map/resources'
import { buildingCost, type Village } from '../../map/villages'
import { describeMood } from '../../map/villageMoods'
import { secondsUntilNextConvoy } from '../countdowns'
import { formatDuration } from '../formatDuration'
import type { Game } from '../useGame'
import { formatPercent } from '../wording'
import { buildingPreview } from './buildingPreview'
import { GarrisonPanel } from './GarrisonPanel'
import { rateText } from './rateText'
import { ResourceAmounts, ResourceIcon } from './ResourceIcon'

export function VillagePanel({ game, village }: { game: Game; village: Village }) {
  const { clock } = game.state.map
  // Whether the garrison's own panel is open. Screen state only (not saved).
  const [garrisonOpen, setGarrisonOpen] = useState(false)
  const showGarrison = garrisonOpen && hasGarrison(village)
  return (
    <div className="village-panel">
      <h3>{village.name}</h3>
      {isUnderAttack(game.state.fights, village.id) && <p className="under-attack">Under attack: defend it from your Mail.</p>}
      {village.mood && <p className={`village-mood village-mood-${village.mood.kind}`}>{describeMood(village.mood, clock)}</p>}
      <p className="shop-detail">
        Stored:{' '}
        {/* Stores fill a little each tick, so they hold fractions; only whole amounts are shown. */}
        <ResourceAmounts kinds={RESOURCE_KINDS} amounts={(kind) => Math.floor(village.stored[kind])} />
      </p>
      <p className="shop-detail">
        Next convoy in {formatDuration(secondsUntilNextConvoy(clock))}, with everything above the stockpile.
      </p>
      {village.banditCamp && <BanditCampWarning />}
      {/* Once the garrison is built, its panel shows the raid chances (with what the troops do about them). */}
      {!hasGarrison(village) && <RaidOdds village={village} />}
      <ul className="shop-list">
        {BUILDING_KINDS.map((kind) =>
          kind === 'garrison' && hasGarrison(village) ? (
            <GarrisonCard key={kind} village={village} open={showGarrison} onToggle={() => setGarrisonOpen(!showGarrison)} />
          ) : (
            <BuildingCard key={kind} game={game} village={village} kind={kind} />
          ),
        )}
      </ul>
      {showGarrison && <GarrisonPanel game={game} village={village} />}
      <Stockpile game={game} village={village} />
    </div>
  )
}

/** A red note while bandits camp on the village's road. */
function BanditCampWarning() {
  return (
    <p className="village-mood village-mood-sickness">Bandits camp on this road, so its convoys are robbed much more often. A quest on the Quest board can clear them.</p>
  )
}

/** The chance of a raid on a village with no garrison, and what a raid does with no troops to stop it. */
function RaidOdds({ village }: { village: Village }) {
  return (
    <p className="shop-detail">
      Raid chance: {formatPercent(villageRaidChance(village))} each time its convoy leaves, {formatPercent(roadRaidChance(village))} for each convoy. With no
      troops, a raid takes everything stored here and a robbed convoy loses its load. A garrison can hire troops to stop them.
    </p>
  )
}

/** How much a share (like STABLE_TRIP_KEEP = 0.9, "keeps 90%") takes away, as a whole percent: 0.9 -> 10. */
function percentCut(keep: number): number {
  return Math.round((1 - keep) * 100)
}

/** What a building that makes nothing does instead, in words (the numbers come from src/config/map.ts). */
const HELPS: Partial<Record<BuildingKind, string>> = {
  garrison: 'Hires troops to guard the village and ride with its convoys, and makes raids less likely. One per village',
  stable: `Each one makes this village's convoys ${percentCut(STABLE_TRIP_KEEP)}% faster (never under ${CONVOY_MIN_TRIP_SECONDS / 60} minutes)`,
}

/**
 * The Garrison's card once it's built: its level and a button to open (or
 * close) the garrison's own panel, where troops are hired and set as escorts.
 */
function GarrisonCard({ village, open, onToggle }: { village: Village; open: boolean; onToggle: () => void }) {
  return (
    <li className="shop-card">
      <div>
        <h3>{BUILDINGS.garrison.name}</h3>
        <p className="shop-detail">Built, level {garrisonLevel(village)}. Hire troops and pick each convoy's escort inside.</p>
      </div>
      <button type="button" className="buy-button" onClick={onToggle} aria-expanded={open}>
        {open ? 'Close garrison' : 'Open garrison'}
      </button>
    </li>
  )
}

/** One building: how many there are, what each makes (or, for a garrison or stable, what it does), its price and a Build button. */
function BuildingCard({ game, village, kind }: { game: Game; village: Village; kind: BuildingKind }) {
  const info = BUILDINGS[kind]
  const cost = buildingCost(village, kind)
  const preview = buildingPreview(village, kind)
  const build = () => game.send({ type: 'buyBuilding', village: village.id, building: kind, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <div>
        <h3>{info.name}</h3>
        <p className="shop-detail">Here: {village.buildings[kind]}</p>
        <p className="shop-detail">
          {info.makes ? (
            <>
              Each makes <ResourceIcon kind={info.makes} /> {rateText(info.perSecond)} {RESOURCE_LABELS[info.makes].toLowerCase()} per second
            </>
          ) : (
            HELPS[kind]
          )}
        </p>
        {preview && <p className="shop-detail">{preview}</p>}
        <p className="shop-detail">
          Price: <strong>{formatCoins(cost)}</strong>
        </p>
      </div>
      {/* Greyed out until you have enough coins. The rules also refuse a build you can't afford. */}
      <button type="button" className="buy-button" onClick={build} disabled={game.state.copper < cost}>
        Build
      </button>
    </li>
  )
}

/** How much of each resource the village keeps when its convoy leaves (a raid that gets past its troops takes what's stored). */
function Stockpile({ game, village }: { game: Game; village: Village }) {
  const set = (resource: ResourceKind, amount: number) =>
    game.send({ type: 'setStockpile', village: village.id, resource, amount, player: LOCAL_PLAYER })
  return (
    <fieldset className="stockpile">
      <legend>Stockpile: what {village.name} keeps when its convoy leaves</legend>
      {RESOURCE_KINDS.map((kind) => (
        <label key={kind}>
          <ResourceIcon kind={kind} /> {RESOURCE_LABELS[kind]}
          <input type="number" min={0} step={1} value={village.stockpile[kind]} onChange={(event) => set(kind, Number(event.target.value))} />
        </label>
      ))}
    </fieldset>
  )
}
