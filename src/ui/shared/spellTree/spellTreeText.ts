/**
 * The words the spell tree screens show (Magic Academy and Temple), kept out of the
 * components so they can be tested on their own.
 */
import { SPELLS, type SpellId } from '../../../battle/magic/spells'
import { RESOURCE_LABELS } from '../../../map/resources'
import { placeInTree, unlockPrice, unlockResource, type UnlockStatus } from '../../../spellTrees/spellTrees'

/** "Unlock for 300 reverence", the Unlock button's words. */
export const unlockLabel = (spell: SpellId): string => {
  return `Unlock for ${unlockPrice(spell)} ${RESOURCE_LABELS[unlockResource(spell)].toLowerCase()}`
}

/** "Unlock Greater Heal first", for a step whose step before it is still locked. */
export const lockedNote = (spell: SpellId): string => {
  const place = placeInTree(spell)
  const before = place && place.step > 0 ? place.path.steps[place.step - 1] : undefined
  return before ? `Unlock ${SPELLS[before].name} first` : 'Locked'
}

/** The short tag on each step: "Unlocked", "Ready to unlock" or "Locked". */
export const stepStatusText = (status: UnlockStatus): string => {
  if (status === 'unlocked') return 'Unlocked'
  return status === 'unlockable' ? 'Ready to unlock' : 'Locked'
}
