/**
 * What a convoy carries, what a village has stored, and the kingdom's
 * supplies, as resource pictures with amounts. Several screens show these
 * (the convoy and village panels, fight letters, Home, Map and Quests), so
 * they're drawn the same way everywhere.
 * Like ResourceAmounts, they draw no box of their own.
 */
import { RESOURCE_KINDS, SUPPLY_KINDS, type Resources, type Supplies } from '../../map/resources'
import { kindsWithSome } from '../shared/text/kindsWithSome'
import { ResourceAmounts } from './ResourceIcon'

/** A convoy's load: only the kinds it actually carries. */
export const CarriedAmounts = ({ load }: { load: Resources }) => {
  return <ResourceAmounts kinds={kindsWithSome(RESOURCE_KINDS, (kind) => load[kind])} amounts={(kind) => load[kind]} />
}

/**
 * A village's stores: every kind, even at 0. Stores fill a little each tick,
 * so they hold fractions; only whole amounts are shown.
 */
export const StoredAmounts = ({ stored }: { stored: Resources }) => {
  return <ResourceAmounts kinds={RESOURCE_KINDS} amounts={(kind) => Math.floor(stored[kind])} />
}

/** Supplies (arrows, gunpowder, reverence, crystals): every kind, even at 0. `onlySome` skips the kinds there are none of. */
export const SupplyAmounts = ({ supplies, onlySome = false }: { supplies: Supplies; onlySome?: boolean }) => {
  const kinds = onlySome ? kindsWithSome(SUPPLY_KINDS, (kind) => supplies[kind]) : SUPPLY_KINDS
  return <ResourceAmounts kinds={kinds} amounts={(kind) => supplies[kind]} />
}
