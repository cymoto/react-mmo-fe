/**
 * Small pictures for the five resources (drawn by scripts/draw-map-art.mjs),
 * and helpers to show amounts with their pictures.
 */
import { RESOURCE_LABELS, type ResourceKind } from '../../map/resources'

export { rateText } from './text/rateText'

/** `title` is what hovering the picture says: the resource's name unless something more is given. */
export const ResourceIcon = ({ kind, title }: { kind: ResourceKind; title?: string }) => {
  return <img className="resource-icon" src={`/art/map/${kind}.svg`} alt={RESOURCE_LABELS[kind]} title={title ?? RESOURCE_LABELS[kind]} />
}

/** An amount with its picture, like [arrow picture] 12. */
export const ResourceAmount = ({ kind, amount }: { kind: ResourceKind; amount: string | number }) => {
  return (
    <span className="resource-amount">
      <ResourceIcon kind={kind} />
      {amount}
    </span>
  )
}

/**
 * One ResourceAmount for each kind, in the order given, like [arrow] 12 [gunpowder] 3.
 * Used for the kingdom's supplies on several screens, and for what a village or convoy holds.
 * It draws no box of its own, so each screen keeps its own wrapper and label around it.
 */
export const ResourceAmounts = <Kind extends ResourceKind>({ kinds, amounts }: { kinds: readonly Kind[]; amounts: (kind: Kind) => string | number }) => {
  return (
    <>
      {kinds.map((kind) => (
        <ResourceAmount key={kind} kind={kind} amount={amounts(kind)} />
      ))}
    </>
  )
}
