import { shownTiers, type MoneyLike } from '../../../economy/money'
import { MoneyIcon } from './MoneyIcon'

/**
 * Shows an amount as four tier counts, biggest first, each with its coin or gem:
 * gold, silver, bronze and copper while you have less than 1 onyx, then the
 * biggest tier you have and the three below it (see shownTiers in economy/money.ts).
 */
export const CoinDisplay = ({ copper }: { copper: MoneyLike }) => {
  return (
    <ul className="coins" aria-label="Your coins">
      {shownTiers(copper).map((tier) => (
        <li key={tier.id} className="coin-row">
          <MoneyIcon tier={tier} />
          <span className="coin-count">{tier.count}</span>
          <span className="coin-name">{tier.name}</span>
        </li>
      ))}
    </ul>
  )
}
