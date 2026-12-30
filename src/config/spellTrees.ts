/**
 * Spell trees config: which spells and miracles the kingdom has to unlock before
 * anyone can be taught them, in what order, and what unlocking costs (n).
 *
 * - The Magic Academy's spells are unlocked with magic crystals, the Temple's
 *   miracles with reverence, both taken from the kingdom's supplies. Unlocking is
 *   for the whole kingdom; teaching each hero still costs copper as before.
 * - Each school has a few paths. A path is a list of steps: each step can only be
 *   unlocked once the step before it is. Its price is UNLOCK_PRICES by its place in
 *   the path (the 1st step 100, the 2nd 300, the 3rd 900).
 * - FREE_SPELLS start unlocked and cost nothing.
 *
 * To add a spell later: put it in its config (spells.ts or miracles.ts), then add
 * its id to a path here (or add a new path). The screens and rules pick it up.
 * See src/spellTrees/spellTrees.ts for the rules.
 */
import type { SpellId, SpellSchool } from '../battle/magic/spells'
import type { SupplyKind } from '../map/resources'

/** One path of a tree, like the Temple's heal path: Heal, then Greater Heal, then Revive. */
export interface SpellPath {
  /** A short id for the screen, like "healing". */
  id: string
  /** The path's name on screen, like "Healing". */
  name: string
  /** The spells along it, first to last. */
  steps: SpellId[]
}

/** The trees: 'spell' is the Magic Academy's, 'miracle' the Temple's. Each is shown as its paths side by side. */
export const SPELL_TREES: Record<SpellSchool, SpellPath[]> = {
  spell: [
    { id: 'fire', name: 'Fire', steps: ['firebolt', 'fireball'] },
    { id: 'lightning', name: 'Lightning', steps: ['lightning-bolt'] },
    { id: 'ice', name: 'Ice', steps: ['ice-wall'] },
  ],
  miracle: [
    { id: 'healing', name: 'Healing', steps: ['heal', 'greater-heal', 'revive'] },
    // n: "haste can go after determination before barrier".
    { id: 'resolve', name: 'Resolve', steps: ['determination', 'haste', 'barrier'] },
  ],
}

/** These start unlocked in every kingdom, for free (n: "u get heal and firebolt for free unlocked"). */
export const FREE_SPELLS: SpellId[] = ['heal', 'firebolt']

/** What unlocking a step costs, by its place in its path: the 1st step, the 2nd, the 3rd. */
export const UNLOCK_PRICES = [100, 300, 900]
/** A step past the end of UNLOCK_PRICES (a long path added later) costs this many times the step before it. */
export const UNLOCK_PRICE_GROWTH = 3

/** What each school's unlocks are paid with, from the kingdom's supplies. */
export const UNLOCK_PAID_WITH: Record<SpellSchool, SupplyKind> = {
  spell: 'crystals',
  miracle: 'reverence',
}
