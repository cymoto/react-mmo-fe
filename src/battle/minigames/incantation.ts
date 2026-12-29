/**
 * Incantations: the four Latin-sounding words typed to cast a spell (see
 * src/config/castingGame.ts for the casting game and its numbers).
 *
 * Both the screen (to show the words) and the rules (to count the letters,
 * which sets how fast the typing was) need the same words, so they're picked
 * here from the battle itself, the same way every time: no dice are rolled,
 * so the battle's seed isn't moved on. The words change as the battle goes on
 * (each turn and each fight scene), and differ from caster to caster and spell to spell.
 */
import { INCANTATION_WORDS, WORDS_PER_CAST } from '../../config/castingGame'
import { SeededDice } from '../../core/random'
import type { Battle } from '../battleState'
import type { SpellId } from '../magic/spells'

/** The words this caster types to cast this spell right now. */
export const incantationFor = (battle: Battle, casterId: string, spell: SpellId): string[] => {
  const dice = new SeededDice(hashText(`${battle.turn}:${battle.nextSceneId}:${casterId}:${spell}`))
  return pickDifferent(INCANTATION_WORDS, WORDS_PER_CAST, dice)
}

/** How many letters an incantation has to type. The gaps between words don't count. */
export const incantationLetters = (words: readonly string[]): number => {
  return words.join('').length
}

/** `count` different items from the list, in a random order (a partial shuffle). */
const pickDifferent = <T>(items: readonly T[], count: number, dice: SeededDice): T[] => {
  const left = [...items]
  const picked: T[] = []
  while (picked.length < count && left.length > 0) {
    // splice takes the item out of `left`, so it can't be picked twice.
    picked.push(left.splice(dice.rollBetween(0, left.length - 1), 1)[0])
  }
  return picked
}

/**
 * Turns text into a whole number, the same one every time for the same text
 * (the well-known "FNV-1a" hash). It's used as a seed for the dice above.
 */
const hashText = (text: string): number => {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193)
  }
  return hash >>> 0
}
