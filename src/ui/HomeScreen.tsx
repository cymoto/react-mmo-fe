import { LOCAL_PLAYER } from '../game/actions'
import { BUILDING_KINDS, BUILDINGS, buildingIncome } from '../game/buildings'
import { formatCoins } from '../game/coins'
import type { AwayEarnings, GameState } from '../game/gameState'
import { BASE_COPPER_PER_SECOND, copperPerSecond } from '../game/income'
import { CoinDisplay } from './CoinDisplay'
import { formatDuration } from './formatDuration'
import type { Game } from './useGame'

/** The home screen: your coins, how fast they come in, and what you earned while away. */
export function HomeScreen({ game }: { game: Game }) {
  const { state, send } = game
  const dismiss = () => send({ type: 'dismissAwayEarnings', player: LOCAL_PLAYER })

  return (
    <section className="panel" aria-labelledby="home-title">
      <h2 id="home-title">Home</h2>
      {state.awayEarnings && <AwayNotice earnings={state.awayEarnings} onDismiss={dismiss} />}
      <CoinDisplay copper={state.copper} />
      <p className="income">
        Income: <strong>{formatCoins(copperPerSecond(state))}</strong> per second
      </p>
      <IncomeBreakdown state={state} />
    </section>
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

/** Where the income comes from: the base amount, then each building you own. */
function IncomeBreakdown({ state }: { state: GameState }) {
  const ownedKinds = BUILDING_KINDS.filter((kind) => state.buildings[kind] > 0)
  return (
    <ul className="income-list" aria-label="Income by source">
      <li>
        <span>Base</span>
        <span>{formatCoins(BASE_COPPER_PER_SECOND)} per second</span>
      </li>
      {ownedKinds.map((kind) => (
        <li key={kind}>
          <span>
            {BUILDINGS[kind].name} × {state.buildings[kind]}
          </span>
          <span>{formatCoins(buildingIncome(state, kind))} per second</span>
        </li>
      ))}
    </ul>
  )
}
