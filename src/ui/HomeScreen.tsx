import { LOCAL_PLAYER } from '../core/actions'
import { formatCoins } from '../economy/coins'
import type { AwayEarnings, GameState } from '../core/gameState'
import { BASE_COPPER_PER_SECOND, copperPerSecond, villagesPerSecond } from '../economy/income'
import { CoinDisplay } from './CoinDisplay'
import { formatDuration } from './formatDuration'
import type { Game } from './useGame'
import { SUPPLY_KINDS } from '../map/resources'
import { ResourceAmount } from './map/ResourceIcon'

/** The home screen: your coins and supplies, how fast coins come in, and what you earned while away. */
export function HomeScreen({ game }: { game: Game }) {
  const { state, send } = game
  const dismiss = () => send({ type: 'dismissAwayEarnings', player: LOCAL_PLAYER })

  return (
    <section className="panel" aria-labelledby="home-title">
      <h2 id="home-title">Home</h2>
      {state.awayEarnings && <AwayNotice earnings={state.awayEarnings} onDismiss={dismiss} />}
      <CoinDisplay copper={state.copper} />
      <KingdomSupplies state={state} />
      <p className="income">
        Income: <strong>{formatCoins(copperPerSecond(state))}</strong> per second
      </p>
      <IncomeBreakdown state={state} />
      {/* Temporary, for testing: 100 gold and 100 of every supply (see src/core/testResources.ts). */}
      <button type="button" className="small-button" onClick={() => send({ type: 'addTestResources', player: LOCAL_PLAYER })}>
        +100 all resources (test)
      </button>
    </section>
  )
}

/** The kingdom's arrows, gunpowder, reverence and magic crystals (what a quest takes with it). */
function KingdomSupplies({ state }: { state: GameState }) {
  return (
    <p className="shop-detail kingdom-supplies" aria-label="Your supplies">
      {SUPPLY_KINDS.map((kind) => (
        <ResourceAmount key={kind} kind={kind} amount={state.map.supplies[kind]} />
      ))}
    </p>
  )
}

/** "While you were away" message, shown until the player presses OK. */
function AwayNotice({ earnings, onDismiss }: { earnings: AwayEarnings; onDismiss: () => void }) {
  return (
    <div className="away-notice" role="status">
      <p>
        While you were away ({formatDuration(earnings.seconds)}) you earned{' '}
        <strong>{formatCoins(earnings.copper)}</strong>.
      </p>
      <button type="button" className="small-button" onClick={onDismiss}>
        OK
      </button>
    </div>
  )
}

/** Where the income comes from: the kingdom itself, and its villages (whose copper comes by convoy). */
function IncomeBreakdown({ state }: { state: GameState }) {
  const fromVillages = villagesPerSecond(state).copper
  return (
    <ul className="income-list" aria-label="Income by source">
      <li>
        <span>The kingdom</span>
        <span>{formatCoins(BASE_COPPER_PER_SECOND)} per second</span>
      </li>
      <li>
        <span>Villages (sent by convoy every 30 minutes)</span>
        <span>{formatCoins(Math.floor(fromVillages))} per second</span>
      </li>
    </ul>
  )
}
