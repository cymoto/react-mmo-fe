/**
 * What a village makes per second and, once it has a garrison, what its troops
 * cost a day. Shown in the village's panel (VillagePanel.tsx), just above what it
 * has stored. These used to sit over the village on the map, where convoys
 * leaving the village covered them (n: "move the upkeep/resources ... generation
 * to above where u see stored goods").
 */
import { hasGarrison } from '../../map/garrison/garrison'
import { RESOURCE_KINDS } from '../../map/resources'
import { villageRates, type Village } from '../../map/villages'
import { ResourceIcon } from './ResourceIcon'
import { rateText } from './text/rateText'
import { rateTitle, upkeepLabel, UPKEEP_TITLE } from './text/villageLabels'

/** The upkeep line (only with a garrison) and the per-second line. `upkeep` is in copper a day. */
export const VillageOutput = ({ village, upkeep }: { village: Village; upkeep: number }) => {
  return (
    <>
      {hasGarrison(village) && (
        <p className="shop-detail village-upkeep" title={UPKEEP_TITLE}>
          {upkeepLabel(upkeep)}
        </p>
      )}
      <VillageRates village={village} />
    </>
  )
}

/** "Makes:" then one small icon and number for each resource, like [copper] 1/s [arrows] 0.1/s. */
const VillageRates = ({ village }: { village: Village }) => {
  const rates = villageRates(village)
  return (
    <p className="shop-detail village-rates" aria-label={`What ${village.name} makes per second`}>
      Makes:{' '}
      {RESOURCE_KINDS.map((kind) => (
        <span key={kind} className="resource-amount" title={rateTitle(kind)}>
          <ResourceIcon kind={kind} title={rateTitle(kind)} />
          {rateText(rates[kind])}/s
        </span>
      ))}
    </p>
  )
}
