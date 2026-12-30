/**
 * Encyclopedia entries for spells (unlocked and taught at the Magic Academy) and miracles (at the Temple).
 */
import { SPELLS, type SpellId } from '../battle/magic/spells'
import { describeFocus, describeReach } from '../battle/descriptions/spellText'
import { describeStatNeeds } from '../heroes/stats'
import { priceFact, type InfoEntry } from './infoEntry'
import { placeInTree, unlockPrice, unlockResource } from '../spellTrees/spellTrees'
import { RESOURCE_LABELS } from '../map/resources'

/** A spell or miracle: its cost (in MP or Divinity, and the matching supply), what it hits, what it needs, its price and how it's unlocked. */
export const spellEntry = (id: SpellId): InfoEntry => {
  const info = SPELLS[id]
  // describeFocus is "" for spells no weapon makes stronger, so it's left out then.
  const facts = [spellCostFact(id), describeReach(id), describeFocus(id), spellNeedsFact(id), priceFact(info.price), unlockFact(id)]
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

/**
 * Where it sits in its tree and what unlocking it costs (see spellTrees/spellTrees.ts), like
 * "Fire path, step 2: unlock at the Magic Academy for 300 magic crystals, after Firebolt",
 * or "Fire path, step 1: starts unlocked" for Heal and Firebolt.
 */
const unlockFact = (id: SpellId): string => {
  const place = placeInTree(id)
  if (!place) return ''
  const where = `${place.path.name} path, step ${place.step + 1}`
  if (unlockPrice(id) === 0) return `${where}: starts unlocked`
  const building = SPELLS[id].school === 'spell' ? 'the Magic Academy' : 'the Temple'
  const after = place.step > 0 ? `, after ${SPELLS[place.path.steps[place.step - 1]].name}` : ''
  return `${where}: unlock at ${building} for ${unlockPrice(id)} ${RESOURCE_LABELS[unlockResource(id)].toLowerCase()}${after}`
}
