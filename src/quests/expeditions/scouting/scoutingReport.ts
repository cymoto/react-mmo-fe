/**
 * The words of a scouting party's letter (n: no AI text, it all comes from the game): who went, how
 * it went, what came home, any supplies that came back unused, and the one line about the place
 * from expeditions.json ("scoutingLine" for each resource).
 */
import { SCOUTING_WORN_OUT_MS } from '../../../config/scoutingParties'
import type { GameState } from '../../../core/gameState'
import { wholeMinutesIn } from '../../../core/timeUnits'
import { formatMoney } from '../../../economy/money'
import { RESOURCE_LABELS, SUPPLY_KINDS, type ResourceKind } from '../../../map/resources'
import type { ScoutingNews } from '../../../mail/scoutingLetters'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { heroesOf } from './scoutingPower'
import { spareSupplies } from './scoutingSupplies'
import type { ScoutingHomecoming, ScoutingParty } from './scoutingTypes'

/** The letter for a party that just got back, sent when it got back. */
export const scoutingLetterNews = (state: GameState, party: ScoutingParty, homecoming: ScoutingHomecoming): ScoutingNews => {
  const trip = EXPEDITION_KIND.resources[party.resource]
  const lines = [whoWentLine(state, party), outcomeLine(party, homecoming), spareLine(party), trip.scoutingLine].filter((line) => line !== '')
  return {
    title: `Your scouting party is back from ${trip.title}`,
    lines,
    outcome: homecoming.outcome,
    resource: party.resource,
    amount: homecoming.amount,
    sentAt: party.returnsAt,
  }
}

/** Like "Mira and Bram went: 3 stops at Medium risk." */
const whoWentLine = (state: GameState, party: ScoutingParty): string => {
  const names = heroesOf(state, party.party).map((hero) => hero.name)
  return `${listInWords(names)} went: ${party.stops} stops at ${EXPEDITION_KIND.risks[party.risk].label} risk.`
}

/** What happened, in a line: what came home and the experience, or that they failed and are worn out. */
const outcomeLine = (party: ScoutingParty, { outcome, amount, experience }: ScoutingHomecoming): string => {
  const haul = amountInWords(party.resource, amount)
  if (outcome === 'success') return `They made it! ${haul} came home, and each of them earned ${experience} experience.`
  if (outcome === 'closeCall') return `A close call: they only brought back ${haul}, and each of them earned ${experience} experience.`
  return `They failed and came home empty-handed. Nobody was lost, but they’re worn out for ${wholeMinutesIn(SCOUTING_WORN_OUT_MS)} minutes.`
}

/** Like "4 Food came back unused.", or "" when everything they took was used. */
const spareLine = (party: ScoutingParty): string => {
  const spare = spareSupplies(party)
  const parts = SUPPLY_KINDS.filter((kind) => spare[kind] > 0).map((kind) => amountInWords(kind, spare[kind]))
  return parts.length > 0 ? `${listInWords(parts)} came back unused.` : ''
}

/** An amount of a resource in words: money for copper ("12 bronze"), else like "45 Arrows". */
const amountInWords = (resource: ResourceKind, amount: number): string => {
  return resource === 'copper' ? formatMoney(amount) : `${amount} ${RESOURCE_LABELS[resource]}`
}

/** A list in words: "Mira", "Mira and Bram", "Mira, Bram and Ilse". */
const listInWords = (items: readonly string[]): string => {
  if (items.length <= 1) return items[0] ?? 'Nobody'
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
