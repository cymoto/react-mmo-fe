import { charismaDiscount } from '../game/charisma'
import type { GameState } from '../game/gameState'

/** Says how much the best Charisma takes off prices, if anything. Shared by the inn and the armory. */
export function CharismaNote({ state }: { state: GameState }) {
  const discount = charismaDiscount(state)
  if (discount === 0) return null
  return <> · Charisma takes {Math.round(discount * 100)}% off prices</>
}
