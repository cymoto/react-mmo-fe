import { nonZeroShownTiers, type MoneyLike } from '../../../economy/money'
import { MoneyIcon } from './MoneyIcon'

/**
 * An amount written in a line of text with a small icon before each tier,
 * like "[gem] 3 sapphire [gem] 4 opal". It names the same tiers as formatMoney
 * (economy/money.ts); use formatMoney where only plain text fits, like a button's label.
 */
export const MoneyText = ({ amount }: { amount: MoneyLike }) => {
  const tiers = nonZeroShownTiers(amount)
  if (tiers.length === 0) return <span className="money-text">0 copper</span>
  return (
    <span className="money-text">
      {tiers.map((tier) => (
        <span key={tier.id} className="money-part">
          <MoneyIcon tier={tier} /> {tier.count} {tier.name}
        </span>
      ))}
    </span>
  )
}
