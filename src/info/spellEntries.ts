/**
 * Encyclopedia entries for spells (bought at the Magic Academy) and miracles (at the Temple).
 */
import { SPELLS, type SpellId } from '../battle/magic/spells'
import { describeFocus, describeReach } from '../battle/descriptions/spellText'
import { describeStatNeeds } from '../heroes/stats'
import { priceFact, type InfoEntry } from './infoEntry'

/** A spell or miracle: its cost (in MP or Divinity, and the matching supply), what it hits, what it needs, and its price. */
export const spellEntry = (id: SpellId): InfoEntry => {
  const info = SPELLS[id]
  // describeFocus is "" for spells no weapon makes stronger, so it's left out then.
  const facts = [spellCostFact(id), describeReach(id), describeFocus(id), spellNeedsFact(id), priceFact(info.price)]
  return { id, name: info.name, facts: facts.filter((fact) => fact !== '') }
}

/** "Costs 3 MP and 3 magic crystals" for a spell, "Costs 3 Divinity and 3 reverence" for a miracle. */
const spellCostFact = (id: SpellId): string => {
  const { pays, cost } = SPELLS[id]
  return pays === 'mp' ? `Costs ${cost} MP and ${cost} magic crystals` : `Costs ${cost} Divinity and ${cost} reverence`
}

/** "Learn with Intelligence 3, cast with Agility 3" (the Agility part only when casting needs some). */
const spellNeedsFact = (id: SpellId): string => {
  const { learnNeeds, castAgility } = SPELLS[id]
  const cast = castAgility > 0 ? `, cast with Agility ${castAgility}` : ''
  return `Learn with ${describeStatNeeds(learnNeeds)}${cast}`
}
