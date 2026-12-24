import { formatCoins } from '../../economy/coins'

/**
 * "You have 3 silver 20 bronze", shown near the top of every store screen
 * (Inn, Armory, Magic Academy, Temple) so the player can see what they can afford.
 */
export function WalletLine({ copper }: { copper: number }) {
  return (
    <p className="income">
      You have <strong>{formatCoins(copper)}</strong>
    </p>
  )
}
