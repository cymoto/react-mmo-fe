/**
 * One village on the world map (part of MapBoard.tsx): when its next convoy
 * leaves, its garrison's upkeep, what it makes per second, and its picture,
 * which opens its panel. A locked village (see map/townUnlocks.ts) shows only its
 * greyed-out picture with a padlock, and its name.
 */
import { VILLAGE_SPOTS } from '../../config/map'
import { hasGarrison } from '../../map/garrison/garrison'
import { RESOURCE_KINDS } from '../../map/resources'
import { villageRates, type Village } from '../../map/villages'
import { classNames } from '../shared/classNames'
import { MAP_ART } from '../art/art'
import { clockCountdown, msUntilNextConvoy } from '../shared/text/countdowns'
import { placeAt } from './mapPlacement'
import { ResourceIcon } from './ResourceIcon'
import { rateText } from './text/rateText'
import { convoyTimerTitle, rateTitle, upkeepLabel, UPKEEP_TITLE } from './text/villageLabels'

interface VillageOnMapProps {
  village: Village
  /** Its place in the map's list, which picks its spot (VILLAGE_SPOTS) and its smoke-test name. */
  index: number
  /** True while its panel is open (it's drawn highlighted). */
  picked: boolean
  onPick: (id: string) => void
  /** The map's clock, for the next-convoy timer. */
  clock: number
  /** What its garrison costs a day, in copper. */
  upkeep: number
  /** True while the village is still locked (see map/townUnlocks.ts): it's drawn greyed out with a padlock. */
  locked: boolean
}

/**
 * One village: when its next convoy leaves, its garrison's upkeep (once it has a garrison),
 * what it makes per second, its picture (a button) and its name. Hovering any label says what it is.
 */
export const VillageOnMap = ({ village, index, picked, onPick, clock, upkeep, locked }: VillageOnMapProps) => {
  if (locked) return <LockedVillageOnMap village={village} index={index} picked={picked} onPick={onPick} />
  return (
    <div className="map-village" style={placeAt(VILLAGE_SPOTS[index])}>
      <span className="convoy-timer" title={convoyTimerTitle()}>
        Convoy in {clockCountdown(msUntilNextConvoy(clock))}
      </span>
      {hasGarrison(village) && (
        <span className="convoy-timer village-upkeep" title={UPKEEP_TITLE}>
          {upkeepLabel(upkeep)}
        </span>
      )}
      <VillageCounter village={village} />
      {/* data-testid is a name for the smoke tests (see smoke/README.md): the first village is "village-0". */}
      <button type="button" className={classNames('village-button', picked && 'village-picked')} data-testid={`village-${index}`} onClick={() => onPick(village.id)}>
        <img src="/art/map/village.svg" alt="" />
      </button>
      <span className="map-label">{village.name}</span>
    </div>
  )
}

/** What the village makes per second, one small icon and number for each resource. */
const VillageCounter = ({ village }: { village: Village }) => {
  const rates = villageRates(village)
  return (
    <ul className="village-counter" aria-label={`What ${village.name} makes per second`}>
      {RESOURCE_KINDS.map((kind) => (
        <li key={kind} title={rateTitle(kind)}>
          <ResourceIcon kind={kind} title={rateTitle(kind)} />
          {rateText(rates[kind])}/s
        </li>
      ))}
    </ul>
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
