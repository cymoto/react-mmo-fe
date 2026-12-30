import type { MoneyLike } from '../../../economy/money'
import { MoneyText } from './MoneyText'

/**
 * "You have [coin] 3 silver [coin] 20 bronze", shown near the top of every store screen
 * (Inn, Armory, Magic Academy, Temple) so the player can see what they can afford.
 */
export const WalletLine = ({ copper }: { copper: MoneyLike }) => {
  return (
    <p className="income">
      You have{' '}
      <strong>
        <MoneyText amount={copper} />
      </strong>
    </p>
  )
}
