import type { TierCount } from '../../../economy/money'
import { gemArt } from '../../art/art'

/**
 * The little picture for one tier of money: a round colored dot for a coin
 * (copper, bronze, silver, gold; colors in money.css beside this file), or a pixel gem for a gem.
 */
export const MoneyIcon = ({ tier }: { tier: Pick<TierCount, 'id' | 'kind'> }) => {
  if (tier.kind === 'coin') return <span className={`coin coin-${tier.id}`} aria-hidden="true" />
  return <img className="coin gem" src={gemArt(tier.id)} alt="" aria-hidden="true" />
}
