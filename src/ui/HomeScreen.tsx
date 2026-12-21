import { formatCoins } from '../game/coins'
import type { GameState } from '../game/gameState'
import { copperPerSecond } from '../game/income'
import { CoinDisplay } from './CoinDisplay'

/** The home screen: your coins and how fast they come in. */
export function HomeScreen({ game }: { game: GameState }) {
  return (
    <section className="panel" aria-labelledby="home-title">
      <h2 id="home-title">Home</h2>
      <CoinDisplay copper={game.copper} />
      <p className="income">
        Income: <strong>{formatCoins(copperPerSecond(game))}</strong> per second
      </p>
    </section>
  )
}
