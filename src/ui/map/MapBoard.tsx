/**
 * The map itself: grass, the shore down the left edge with the port town
 * on it, a road from the castle to each village and one to the port, the castle, the villages
 * with their next-convoy timers, and the convoys. (What each village makes per second and
 * its garrison's upkeep are in its panel under the map, so convoys don't cover them.)
 *
 * Everything is placed by percent of the map's size (positions come from
 * src/config/map.ts), so the map can be any width. Convoys are drawn
 * partway along their road, worked out from the map's clock, and CSS
 * "transition" slides them smoothly between ticks.
 *
 * Each thing on it is its own small component: the castle, shore, port, roads
 * and bandit camps in MapLandmarks.tsx, a village in VillageOnMap.tsx and a
 * convoy in ConvoyOnMap.tsx.
 */
import { MAP_HEIGHT, MAP_WIDTH } from '../../config/map'
import type { WorldMap } from '../../map/worldMap'
import { isPortOpen, isVillageOpen, PORT_TOWN_ID } from '../../map/townUnlocks'
import { ConvoyOnMap } from './ConvoyOnMap'
import { CampOnMap, KingdomOnMap, PortOnMap, Roads, Shore } from './MapLandmarks'
import { VillageOnMap } from './VillageOnMap'

/** What the Port panel's open/closed state uses for the port in place of a village id (the same id the unlock rules use). */
export const PORT_PICK_ID = PORT_TOWN_ID

/**
 * The whole map. `picked` is the id of the village whose panel is open (it's drawn highlighted);
 * `onPick` and `onPickConvoy` tell the Map screen which village or convoy was clicked.
 * Villages are matched to their spots by their place in the list: the first village sits on
 * VILLAGE_SPOTS[0], and so on.
 */
export const MapBoard = ({
  map,
  picked,
  onPick,
  onPickConvoy,
  portNeedsYou,
  lockedTooltip,
}: {
  map: WorldMap
  /** The id of the open village, or PORT_PICK_ID when the port's panel is open. */
  picked: string | null
  onPick: (id: string) => void
  onPickConvoy: (id: string) => void
  /** True while pirates wait to be fought (a trip stopped at sea, or a raid): the port gets a red "!". */
  portNeedsYou: boolean
  /** How to unlock a locked town (a village id or PORT_TOWN_ID), shown when it's hovered or tapped; null for none. */
  lockedTooltip: (townId: string) => string | null
}) => {
  return (
    <div className="world-map" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
      <Shore />
      {/* Roads go under the port town, so the port's road starts beneath its picture. */}
      <Roads />
      <PortOnMap
        picked={picked === PORT_PICK_ID} alert={portNeedsYou} locked={!isPortOpen(map)}
        lockedTooltip={lockedTooltip(PORT_TOWN_ID)}
        onPick={() => onPick(PORT_PICK_ID)}
      />
      <KingdomOnMap name={map.kingdomName} />
      {map.villages.map((village, index) => (
        <VillageOnMap
          key={village.id}
          village={village}
          index={index}
          picked={village.id === picked}
          onPick={onPick}
          clock={map.clock}
          locked={!isVillageOpen(map, village.id)}
          lockedTooltip={lockedTooltip(village.id)}
        />
      ))}
      {map.villages.map((village, index) => village.banditCamp && <CampOnMap key={`camp-${village.id}`} village={village} index={index} />)}
      {map.convoys.map((convoy) => (
        <ConvoyOnMap key={convoy.id} convoy={convoy} map={map} onPick={onPickConvoy} />
      ))}
    </div>
  )
}
