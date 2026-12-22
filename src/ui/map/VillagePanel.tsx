/**
 * The panel for the village the player clicked: what it has stored, its
 * buildings (with a Build button for each), its stockpile, its raid chances,
 * and any festival, sickness or grateful mood going on.
 */
import { BUILDINGS } from '../../config/buildings'
import { CONVOY_EVERY_MS, CONVOY_MIN_TRIP_SECONDS, GARRISON_RAID_KEEP, STABLE_TRIP_KEEP } from '../../config/map'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatCoins } from '../../economy/coins'
import { defenseChance, roadRaidChance, villageRaidChance } from '../../map/raids'
import { BUILDING_KINDS, RESOURCE_KINDS, RESOURCE_LABELS, type BuildingKind, type ResourceKind } from '../../map/resources'
import { buildingCost, type Village } from '../../map/villages'
import { describeMood } from '../../map/villageMoods'
import { formatDuration } from '../formatDuration'
import type { Game } from '../useGame'
import { rateText, ResourceAmount, ResourceIcon } from './ResourceIcon'

export function VillagePanel({ game, village }: { game: Game; village: Village }) {
  const untilConvoy = Math.ceil((CONVOY_EVERY_MS - (game.state.map.clock % CONVOY_EVERY_MS)) / 1000)
  return (
    <div className="village-panel">
      <h3>{village.name}</h3>
      {village.mood && <p className={`village-mood village-mood-${village.mood.kind}`}>{describeMood(village.mood, game.state.map.clock)}</p>}
      <p className="shop-detail">
        Stored:{' '}
        {RESOURCE_KINDS.map((kind) => (
          <ResourceAmount key={kind} kind={kind} amount={Math.floor(village.stored[kind])} />
        ))}
      </p>
      <p className="shop-detail">
        Next convoy in {formatDuration(untilConvoy)}, with everything above the stockpile.
      </p>
      {village.banditCamp && (
        <p className="village-mood village-mood-sickness">Bandits camp on this road, so its convoys are robbed much more often. A quest on the Quest board can clear them.</p>
      )}
      <RaidOdds village={village} />
      <ul className="shop-list">
        {BUILDING_KINDS.map((kind) => (
          <BuildingCard key={kind} game={game} village={village} kind={kind} />
        ))}
      </ul>
      <Stockpile game={game} village={village} />
    </div>
  )
}

/** The chance of a raid on the village and its road, and of beating one off. */
function RaidOdds({ village }: { village: Village }) {
  const percent = (chance: number) => `${Math.round(chance * 1000) / 10}%`
  return (
    <p className="shop-detail">
      Raid chance: {percent(villageRaidChance(village))} each time its convoy leaves, {percent(roadRaidChance(village))} for each convoy. Beats off a
      raid {percent(defenseChance(village))} of the time.
    </p>
  )
}

/** What a building that makes nothing does instead, in words (the numbers come from src/config/map.ts). */
const HELPS: Partial<Record<BuildingKind, string>> = {
  garrison: `Each one cuts the raid chance on the village and its road by ${Math.round((1 - GARRISON_RAID_KEEP) * 100)}%`,
  stable: `Each one makes this village's convoys ${Math.round((1 - STABLE_TRIP_KEEP) * 100)}% faster (never under ${CONVOY_MIN_TRIP_SECONDS / 60} minutes)`,
}

/** One building: how many there are, what each makes, its price and a Build button. */
function BuildingCard({ game, village, kind }: { game: Game; village: Village; kind: BuildingKind }) {
  const info = BUILDINGS[kind]
  const cost = buildingCost(village, kind)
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

/** How much of each resource the village keeps when its convoy leaves. More stored means a better chance against raiders. */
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
