/**
 * How an aid quest's convoy battle ended (n): "a destroyed cart's cargo is lost; a failed quest
 * loses all of it". The cargo rides in the 7 carts, an even share in each, and the carts
 * lose it as a garrison convoy's carts do (see map/raids/cartLoad.ts): a destroyed cart
 * loses its whole share, and every hit a cart takes spills 5% of what's left of its share.
 * A lost battle (every cart destroyed, every hero down, or your own character down) fails the quest.
 */
import { isCart } from '../../battle/board/structures'
import type { Battle } from '../../battle/battleState'
import { cartsDestroyed, keptPartOfLoad } from '../../map/raids/cartLoad'
import { cargoShare, cargoTotal, type AidRun } from './aidQuest'

/** The aid run after its convoy battle (what the carts still carry, or lost), and the lines that say how it went. */
export const afterConvoyBattle = (aid: AidRun, battle: Battle): { aid: AidRun; outcome: string[] } => {
  if (battle.result === 'lost') return { aid: { ...aid, lost: true }, outcome: ['The raiders took the convoy. The aid is lost.'] }
  const carts = battle.units.filter(isCart)
  const carried = cargoShare(aid.carried, keptPartOfLoad(carts))
  return { aid: { ...aid, carried }, outcome: ['You saw the convoy through!', ...cargoLossLines(aid, carried, cartsDestroyed(carts))] }
}

/** What the carts lost, if anything: how many were destroyed, and how much food and medicine is left. */
const cargoLossLines = (before: AidRun, carried: AidRun['carried'], destroyed: number): string[] => {
  if (cargoTotal(carried) === cargoTotal(before.carried)) return []
  const lines: string[] = []
  if (destroyed > 0) lines.push(destroyed === 1 ? '1 cart was destroyed and its cargo lost.' : `${destroyed} carts were destroyed and their cargo lost.`)
  lines.push(`The carts still carry ${carried.food} food and ${carried.medicine} medicine.`)
  return lines
}
