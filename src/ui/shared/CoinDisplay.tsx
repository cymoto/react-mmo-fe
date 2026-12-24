import { COIN_NAMES, splitIntoCoins } from '../../economy/coins'

/** Shows an amount as four coin counts: gold, silver, bronze and copper, each with a colored coin. */
export function CoinDisplay({ copper }: { copper: number }) {
  const purse = splitIntoCoins(copper)
  return (
    <ul className="coins" aria-label="Your coins">
      {COIN_NAMES.map((name) => (
        <li key={name} className="coin-row">
          <span className={`coin coin-${name}`} aria-hidden="true" />
          <span className="coin-count">{purse[name]}</span>
          <span className="coin-name">{name}</span>
        </li>
      ))}
    </ul>
  )
}
