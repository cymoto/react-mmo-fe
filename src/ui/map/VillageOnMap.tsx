/**
 * One village on the world map (part of MapBoard.tsx): when its next convoy
 * leaves, and its picture, which opens its panel. Its garrison's upkeep and what
 * it makes per second are in that panel, above what it has stored (n: convoys
 * leaving the village covered them on the map; see VillageOutput.tsx). A locked village (see map/townUnlocks.ts) shows only its
 * greyed-out picture with a padlock, and its name.
 */
import { VILLAGE_SPOTS } from '../../config/map'
import type { Village } from '../../map/villages'
import { classNames } from '../shared/classNames'
import { MAP_ART } from '../art/art'
import { clockCountdown, msUntilNextConvoy } from '../shared/text/countdowns'
import { placeAt } from './mapPlacement'
import { convoyTimerTitle } from './text/villageLabels'

interface VillageOnMapProps {
  village: Village
  /** Its place in the map's list, which picks its spot (VILLAGE_SPOTS) and its smoke-test name. */
  index: number
  /** True while its panel is open (it's drawn highlighted). */
  picked: boolean
  onPick: (id: string) => void
  /** The map's clock, for the next-convoy timer. */
  clock: number
  /** True while the village is still locked (see map/townUnlocks.ts): it's drawn greyed out with a padlock. */
  locked: boolean
}

/**
 * One village: when its next convoy leaves, its picture (a button) and its name.
 * Hovering the timer says what it is.
 */
export const VillageOnMap = ({ village, index, picked, onPick, clock, locked }: VillageOnMapProps) => {
  if (locked) return <LockedVillageOnMap village={village} index={index} picked={picked} onPick={onPick} />
  return (
    <div className="map-village" style={placeAt(VILLAGE_SPOTS[index])}>
      <span className="convoy-timer" title={convoyTimerTitle()}>
        Convoy in {clockCountdown(msUntilNextConvoy(clock))}
      </span>
      {/* data-testid is a name for the smoke tests (see smoke/README.md): the first village is "village-0". */}
      <button type="button" className={classNames('village-button', picked && 'village-picked')} data-testid={`village-${index}`} onClick={() => onPick(village.id)}>
        <img src="/art/map/village.svg" alt="" />
      </button>
      <span className="map-label">{village.name}</span>
    </div>
  )
}

/**
 * A locked village: only its picture (greyed out, with a padlock over it) and its name.
 * Clicking it still opens its panel, which says how to unlock it.
 */
const LockedVillageOnMap = ({ village, index, picked, onPick }: Pick<VillageOnMapProps, 'village' | 'index' | 'picked' | 'onPick'>) => {
  return (
    <div className="map-village map-town-locked" style={placeAt(VILLAGE_SPOTS[index])}>
      <button
        type="button"
        className={classNames('village-button', picked && 'village-picked')}
        data-testid={`village-${index}`}
        data-locked="true"
        title={`${village.name} is locked`}
        onClick={() => onPick(village.id)}
      >
        <img src="/art/map/village.svg" alt="" />
        <TownPadlock />
      </button>
      <span className="map-label">{village.name}</span>
    </div>
  )
}

/** The padlock drawn over a locked town's picture (the village's or the port's). */
export const TownPadlock = () => {
  return <img className="map-padlock" src={MAP_ART.padlock} alt="Locked" />
}
