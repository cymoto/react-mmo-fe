/**
 * The map itself: grass, a road from the castle to each village, the
 * castle, the villages with their next-convoy timers and per-second
 * counters, and the convoys.
 *
 * Everything is placed by percent of the map's size (positions come from
 * src/config/map.ts), so the map can be any width. Convoys are drawn
 * partway along their road, worked out from the map's clock, and CSS
 * "transition" slides them smoothly between ticks.
 */
import { CONVOY_EVERY_MS, KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, VILLAGE_SPOTS } from '../../config/map'
import { convoyProgress, type Convoy } from '../../map/convoys'
import { RESOURCE_KINDS } from '../../map/resources'
import { villageRates, type Village } from '../../map/villages'
import type { WorldMap } from '../../map/worldMap'
import { rateText, ResourceIcon } from './ResourceIcon'

/** A spot on the map as CSS left/top percents. */
function placeAt(spot: { x: number; y: number }) {
  return { left: `${(spot.x * 100) / MAP_WIDTH}%`, top: `${(spot.y * 100) / MAP_HEIGHT}%` }
}

export function MapBoard({
  map,
  picked,
  onPick,
  onPickConvoy,
}: {
  map: WorldMap
  picked: string | null
  onPick: (id: string) => void
  onPickConvoy: (id: string) => void
}) {
  return (
    <div className="world-map" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
      <Roads />
      <img className="map-castle" src="/art/map/castle.svg" alt={map.kingdomName ?? 'The kingdom'} style={placeAt(KINGDOM_SPOT)} />
      {map.kingdomName && (
        <span className="map-label map-kingdom-label" style={placeAt({ x: KINGDOM_SPOT.x, y: KINGDOM_SPOT.y + 6 })}>
          {map.kingdomName}
        </span>
      )}
      {map.villages.map((village, index) => (
        <VillageOnMap key={village.id} village={village} index={index} picked={village.id === picked} onPick={onPick} clock={map.clock} />
      ))}
      {map.villages.map((village, index) => village.banditCamp && <CampOnMap key={`camp-${village.id}`} village={village} index={index} />)}
      {map.convoys.map((convoy) => (
        <ConvoyOnMap key={convoy.id} convoy={convoy} map={map} onPick={onPickConvoy} />
      ))}
    </div>
  )
}

/** A bandit camp: a small red tent with a campfire, partway along the village's road. */
function CampOnMap({ village, index }: { village: Village; index: number }) {
  const spot = VILLAGE_SPOTS[index]
  // 60% of the way from the castle to the village.
  const at = { x: KINGDOM_SPOT.x + (spot.x - KINGDOM_SPOT.x) * 0.6, y: KINGDOM_SPOT.y + (spot.y - KINGDOM_SPOT.y) * 0.6 }
  return (
    <svg className="map-camp" style={placeAt(at)} viewBox="0 0 12 10" shapeRendering="crispEdges" role="img" aria-label={`Bandit camp on the road to ${village.name}`}>
      <title>{`Bandit camp on the road to ${village.name}`}</title>
      <polygon points="1,9 5,2 9,9" fill="#b91c1c" stroke="#1b1f2a" strokeWidth={0.6} />
      <rect x={4.4} y={6} width={1.2} height={3} fill="#1b1f2a" />
      <rect x={9.5} y={7.5} width={2} height={1.5} fill="#6b4a2a" />
      <rect x={10} y={6} width={1} height={1.5} fill="#f59e0b" />
    </svg>
  )
}

/** A dirt road from the castle to each village: a dark edge line with a sandy line on top. */
function Roads() {
  return (
    <svg className="map-roads" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      {VILLAGE_SPOTS.map((spot, index) => (
        <g key={index}>
          <line x1={KINGDOM_SPOT.x} y1={KINGDOM_SPOT.y} x2={spot.x} y2={spot.y} stroke="#5a3e22" strokeWidth={3} />
          <line x1={KINGDOM_SPOT.x} y1={KINGDOM_SPOT.y} x2={spot.x} y2={spot.y} stroke="#c8a46a" strokeWidth={2} strokeDasharray="3 0.6" />
        </g>
      ))}
    </svg>
  )
}

/** One village: when its next convoy leaves, what it makes per second, its picture (a button) and its name. */
function VillageOnMap({
  village,
  index,
  picked,
  onPick,
  clock,
}: {
  village: Village
  index: number
  picked: boolean
  onPick: (id: string) => void
  clock: number
}) {
  const rates = villageRates(village)
  return (
    <div className="map-village" style={placeAt(VILLAGE_SPOTS[index])}>
      <span className="convoy-timer" title="When this village's next convoy leaves">
        Convoy in {countdown(CONVOY_EVERY_MS - (clock % CONVOY_EVERY_MS))}
      </span>
      <ul className="village-counter" aria-label={`What ${village.name} makes per second`}>
        {RESOURCE_KINDS.map((kind) => (
          <li key={kind}>
            <ResourceIcon kind={kind} />
            {rateText(rates[kind])}/s
          </li>
        ))}
      </ul>
      <button type="button" className={picked ? 'village-button village-picked' : 'village-button'} onClick={() => onPick(village.id)}>
        <img src="/art/map/village.svg" alt="" />
      </button>
      <span className="map-label">{village.name}</span>
    </div>
  )
}

/** Milliseconds as a short countdown, like "42:07". */
function countdown(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const minutes = Math.floor(total / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

/** A convoy cart partway along its road. Clicking it shows what it carries and when it arrives. */
function ConvoyOnMap({ convoy, map, onPick }: { convoy: Convoy; map: WorldMap; onPick: (id: string) => void }) {
  const index = map.villages.findIndex((village) => village.id === convoy.village)
  if (index < 0) return null
  const from = VILLAGE_SPOTS[index]
  const share = convoyProgress(convoy, map.clock)
  const spot = { x: from.x + (KINGDOM_SPOT.x - from.x) * share, y: from.y + (KINGDOM_SPOT.y - from.y) * share }
  // Turn the cart to face the way it's going (the picture faces right).
  const facingLeft = KINGDOM_SPOT.x < from.x
  return (
    <button
      type="button"
      className="map-convoy"
      title={`A convoy from ${map.villages[index].name}`}
      onClick={() => onPick(convoy.id)}
      style={placeAt(spot)}
    >
      <img src="/art/map/convoy.svg" alt={`A convoy from ${map.villages[index].name}`} style={facingLeft ? { transform: 'scaleX(-1)' } : undefined} />
    </button>
  )
}
