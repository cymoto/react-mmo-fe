/**
 * Spells and miracles in words, for the stores and the Info tab, so both
 * describe a spell the same way.
 */
import { BARRIER_BLOCK, BARRIER_TURNS, DETERMINATION_TURNS, HASTE_MOVE, HASTE_TURNS, REVIVE_HP_SHARE } from '../../config/miracles'
import { ICE_WALL_LENGTH, ICE_WALL_TURNS } from '../../config/spells'
import { scalesWithPower, SPELLS, type SpellId } from '../magic/spells'
import { focusWeaponName, unfocusedPercent } from '../magic/castingFocus'
import { percentText } from './words'

/** What the spell hits or does, in a few words, like "Hits one enemy up to 3 away". */
export const describeReach = (spell: SpellId): string => {
  const { targets, range, effect } = SPELLS[spell]
  if (targets === 'area') return `Hits every enemy in a 3 x 3 area up to ${range} away`
  if (targets === 'line') return `Shoots ${range} tiles in a straight line and hits the first one in the way`
  if (targets === 'wall') return `Raises a wall of ice ${ICE_WALL_LENGTH} tiles long up to ${range} away. It blocks walking and shots, and melts after ${ICE_WALL_TURNS} enemy turns`
  if (targets === 'fallen') return `Brings back a fallen ally next to you with ${percentText(REVIVE_HP_SHARE)} of their HP`
  if (effect === 'haste') return `Lets someone up to ${range} away walk ${HASTE_MOVE} tiles farther for ${HASTE_TURNS} turns`
  if (effect === 'determination') return `Steadies someone up to ${range} away for ${DETERMINATION_TURNS} turns: their melee strike and their aim are easier`
  if (effect === 'barrier') return `Shields someone up to ${range} away: they take ${BARRIER_BLOCK} less damage from each hit for ${BARRIER_TURNS} turns`
  if (targets === 'ally') return `Heals someone up to ${range} away`
  return `Hits one enemy up to ${range} away`
}

/** What casting it costs, like "3 MP" or "2 Divinity". */
export const describeCost = (spell: SpellId): string => {
  const info = SPELLS[spell]
  return `${info.cost} ${info.pays === 'mp' ? 'MP' : 'Divinity'}`
}

/**
 * "Full strength only with an Oak staff in hand (25% without)" for a spell that hurts or
 * heals (see castingFocus.ts), or "" for one that doesn't, since no weapon changes it.
 */
export const describeFocus = (spell: SpellId): string => {
  if (!scalesWithPower(spell)) return ''
  return `Full strength only with ${focusWeaponName(SPELLS[spell].school)} in hand (${unfocusedPercent()} without)`
}
