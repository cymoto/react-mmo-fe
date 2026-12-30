/**
 * Spell trees: the kingdom unlocks spells at the Magic Academy (with magic crystals)
 * and miracles at the Temple (with reverence) before any hero can be taught them.
 *
 * The trees themselves (which paths, which steps, the prices) are plain data in
 * src/config/spellTrees.ts. This file answers questions about them ("is Revive
 * unlocked?", "what does Fireball cost to unlock?") and holds the unlockSpell rule.
 *
 * What's unlocked is kept in state.unlockedSpells. FREE_SPELLS (Heal and Firebolt)
 * are always unlocked and never stored there, so a game that has unlocked nothing
 * yet (or an older save without the list) simply has those two.
 */
import type { UnlockSpellAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { isSpellId, SPELLS, type SpellId } from '../battle/magic/spells'
import { FREE_SPELLS, SPELL_TREES, UNLOCK_PAID_WITH, UNLOCK_PRICE_GROWTH, UNLOCK_PRICES, type SpellPath } from '../config/spellTrees'
import type { SupplyKind } from '../map/resources'

/** Where a spell sits in its tree: unlocked, ready to unlock (the step before it is), or locked behind an earlier step. */
export type UnlockStatus = 'unlocked' | 'unlockable' | 'locked'

/** The path a spell is on, and its place along it (0 is the first step). Undefined for a spell in no path. */
export const placeInTree = (spell: SpellId): { path: SpellPath; step: number } | undefined => {
  const path = SPELL_TREES[SPELLS[spell].school].find((candidate) => candidate.steps.includes(spell))
  return path ? { path, step: path.steps.indexOf(spell) } : undefined
}

/** What unlocking a spell costs: by its place in its path (see UNLOCK_PRICES), or 0 for Heal and Firebolt, which start unlocked. */
export const unlockPrice = (spell: SpellId): number => {
  if (FREE_SPELLS.includes(spell)) return 0
  return priceOfStep(placeInTree(spell)?.step ?? 0)
}

/** The price of a step along a path: from UNLOCK_PRICES, or the last price grown by UNLOCK_PRICE_GROWTH each step past the list. */
const priceOfStep = (step: number): number => {
  if (step < UNLOCK_PRICES.length) return UNLOCK_PRICES[step]
  const stepsPast = step - (UNLOCK_PRICES.length - 1)
  return UNLOCK_PRICES[UNLOCK_PRICES.length - 1] * UNLOCK_PRICE_GROWTH ** stepsPast
}

/** The supply that unlocking a spell takes: magic crystals for a spell, reverence for a miracle. */
export const unlockResource = (spell: SpellId): SupplyKind => {
  return UNLOCK_PAID_WITH[SPELLS[spell].school]
}

/** True if the kingdom may teach the spell: it starts unlocked, or the kingdom has unlocked it. */
export const isUnlocked = (state: GameState, spell: SpellId): boolean => {
  return FREE_SPELLS.includes(spell) || unlockedList(state).includes(spell)
}

/** The spells the kingdom has paid to unlock (an older save without the list has none). */
const unlockedList = (state: GameState): SpellId[] => {
  return state.unlockedSpells ?? []
}

/** True when the step before the spell in its path is unlocked (or it's the first step). A spell in no path can't be unlocked. */
const isNextInPath = (state: GameState, spell: SpellId): boolean => {
  const place = placeInTree(spell)
  if (!place) return false
  return place.step === 0 || isUnlocked(state, place.path.steps[place.step - 1])
}

/** Unlocked, ready to unlock (whether or not the kingdom can pay yet), or locked behind the step before it. */
export const unlockStatus = (state: GameState, spell: SpellId): UnlockStatus => {
  if (isUnlocked(state, spell)) return 'unlocked'
  return isNextInPath(state, spell) ? 'unlockable' : 'locked'
}

/** True if the kingdom has enough of the supply to pay for the unlock. */
export const canPayUnlock = (state: GameState, spell: SpellId): boolean => {
  return state.map.supplies[unlockResource(spell)] >= unlockPrice(spell)
}

/** True if the spell is ready to unlock and the kingdom can pay for it. */
export const canUnlock = (state: GameState, spell: SpellId): boolean => {
  return unlockStatus(state, spell) === 'unlockable' && canPayUnlock(state, spell)
}

/**
 * Pays the supply and unlocks the spell for the whole kingdom.
 * Nothing changes for a made-up spell, one already unlocked, one whose step before it
 * isn't unlocked yet, or when the kingdom can't pay.
 */
export const unlockSpell = (state: GameState, action: UnlockSpellAction): GameState => {
  if (!isSpellId(action.spell) || !canUnlock(state, action.spell)) return state
  return withUnlocked(paidForUnlock(state, action.spell), action.spell)
}

/** The state with the unlock's price taken out of the kingdom's supplies. */
const paidForUnlock = (state: GameState, spell: SpellId): GameState => {
  const kind = unlockResource(spell)
  const supplies = { ...state.map.supplies, [kind]: state.map.supplies[kind] - unlockPrice(spell) }
  return { ...state, map: { ...state.map, supplies } }
}

/** The state with the spell added to the end of the kingdom's unlocked list. */
const withUnlocked = (state: GameState, spell: SpellId): GameState => {
  return { ...state, unlockedSpells: [...unlockedList(state), spell] }
}
