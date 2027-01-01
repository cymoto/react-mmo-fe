/**
 * The small labels for a village: its next convoy (over it on the map), what it
 * makes per second and its garrison's upkeep (in its panel, above what it has
 * stored), what each says when the mouse hovers over it, plus the upkeep line on
 * the garrison's building card.
 * Plain functions, so they're easy to test.
 */
import { formatMoney } from '../../../economy/money'
import { RESOURCE_LABELS, type ResourceKind } from '../../../map/resources'

/** What hovering a per-second number says, like "Copper this village makes per second". */
export const rateTitle = (kind: ResourceKind): string => {
  return `${RESOURCE_LABELS[kind]} this village makes per second`
}

/** What hovering the convoy timer says. */
export const convoyTimerTitle = (): string => {
  return "When this village's next convoy leaves"
}

/** The garrison's upkeep in the village's panel, like "Upkeep 5 copper/day". */
export const upkeepLabel = (perDay: number): string => {
  return `Upkeep ${formatMoney(perDay)}/day`
}

/** What hovering the upkeep label says. */
export const UPKEEP_TITLE = "What this village's garrison troops cost a day (at home or out with convoys)"

/** The garrison card's upkeep line: "Upkeep now: 7 copper a day.", or nothing while it has no troops. */
export const garrisonCardUpkeep = (perDay: number): string => {
  return perDay > 0 ? `Upkeep now: ${formatMoney(perDay)} a day.` : 'Upkeep now: nothing (no troops yet).'
}
