/**
 * Small pictures for the five resources (drawn by scripts/draw-map-art.mjs),
 * and a helper to show an amount with its picture.
 */
import { RESOURCE_LABELS, type ResourceKind } from '../../game/map/resources'

export function ResourceIcon({ kind }: { kind: ResourceKind }) {
  return <img className="resource-icon" src={`/art/map/${kind}.svg`} alt={RESOURCE_LABELS[kind]} title={RESOURCE_LABELS[kind]} />
}

/** An amount with its picture, like [arrow picture] 12. */
export function ResourceAmount({ kind, amount }: { kind: ResourceKind; amount: string | number }) {
  return (
    <span className="resource-amount">
      <ResourceIcon kind={kind} />
      {amount}
    </span>
  )
}

/** A per-second rate as short text: "3", "0.1", "0.05", or "0" when nothing is made. */
export function rateText(perSecond: number): string {
  if (perSecond === 0) return '0'
  return String(Math.round(perSecond * 100) / 100)
}
