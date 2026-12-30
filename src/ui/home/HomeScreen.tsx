import { LOCAL_PLAYER } from '../../core/actions'
import type { AwayEarnings, GameState } from '../../core/gameState'
import { formatMoney } from '../../economy/money'
import { BASE_COPPER_PER_SECOND, copperPerSecond, villagesPerSecond } from '../../economy/income'
import { SUPPLY_KINDS } from '../../map/resources'
import { awayEventLines, hasAwayNews } from './awayReport'
import { CoinDisplay } from '../shared/money/CoinDisplay'
import { fightsWaitingLine } from '../mail/landFight/fightText'
import { kindsWithSome } from '../shared/text/kindsWithSome'
import { SupplyAmounts } from '../map/HeldAmounts'
import type { Game } from '../useGame'

/**
 * The home screen: your coins and supplies, how fast coins come in, what happened on the map while you were away,
 * and any ambushes or attacks waiting for you in the Mail.
 *
 * Like every screen, it gets `game` from useGame (see useGame.ts): `game.state` to read and
 * `game.send` to ask the rules to do something. It keeps no state of its own.
 */
export const HomeScreen = ({ game }: { game: Game }) => {
  const { state, send } = game
  const dismiss = () => send({ type: 'dismissAwayEarnings', player: LOCAL_PLAYER })

  return (
    <section className="panel" aria-labelledby="home-title">
      <h2 id="home-title">Home</h2>
      {state.awayEarnings && hasAwayNews(state.awayEarnings) && <AwayNotice earnings={state.awayEarnings} onDismiss={dismiss} />}
      <FightsWaiting state={state} />
      <CoinDisplay copper={state.copper} />
      <KingdomSupplies state={state} />
      <p className="income">
        Income: <strong>{formatMoney(copperPerSecond(state))}</strong> per second
      </p>
      <IncomeBreakdown state={state} />
      <TestResourcesButton game={game} />
    </section>
  )
}

/** Temporary, for testing: 100 gold and 100 of every supply (see src/core/testResources.ts). */
const TestResourcesButton = ({ game }: { game: Game }) => {
  return (
    <button type="button" className="small-button" onClick={() => game.send({ type: 'addTestResources', player: LOCAL_PLAYER })}>
      +100 all resources (test)
    </button>
  )
}

/** A red line while convoys are ambushed, villages attacked, trade trips stopped by pirates or the port raided, like "1 convoy ambushed. Open your Mail to fight." */
const FightsWaiting = ({ state }: { state: GameState }) => {
  const line = fightsWaitingLine(state.fights, state.port.fights)
  if (!line) return null
  return (
    <p className="under-attack" role="status">
      {line}
    </p>
  )
}

/** The kingdom's arrows, gunpowder, reverence and magic crystals (what a quest takes with it). */
const KingdomSupplies = ({ state }: { state: GameState }) => {
  return (
    <p className="shop-detail kingdom-supplies" aria-label="Your supplies">
      <SupplyAmounts supplies={state.map.supplies} />
    </p>
  )
}

/**
 * "While you were away" report: convoys and their supplies, and raids. Shown until the player
 * presses OK. The copper earned isn't mentioned; it's simply added to your money.
 */
const AwayNotice = ({ earnings, onDismiss }: { earnings: AwayEarnings; onDismiss: () => void }) => {
  return (
    <div className="away-notice" role="status">
      <p>While you were away:</p>
      <AwaySupplies earnings={earnings} />
      <AwayEvents lines={awayEventLines(earnings)} />
      <button type="button" className="small-button" onClick={onDismiss}>
        OK
      </button>
    </div>
  )
}

/** The supplies the convoys brought, as icons with amounts (only the kinds that came in). */
const AwaySupplies = ({ earnings }: { earnings: AwayEarnings }) => {
  const brought = kindsWithSome(SUPPLY_KINDS, (kind) => earnings.supplies[kind])
  if (brought.length === 0) return null
  return (
    <p className="shop-detail" aria-label="Supplies brought in">
      Convoys brought: <SupplyAmounts supplies={earnings.supplies} onlySome />
    </p>
  )
}

/** The list of what happened on the map, or nothing when nothing did. */
const AwayEvents = ({ lines }: { lines: string[] }) => {
  if (lines.length === 0) return null
  return (
    <ul className="away-events">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

/** Where the income comes from: the kingdom itself, and its villages (whose copper comes by convoy). */
const IncomeBreakdown = ({ state }: { state: GameState }) => {
  const fromVillages = villagesPerSecond(state).copper
  return (
    <ul className="income-list" aria-label="Income by source">
      <li>
        <span>The kingdom</span>
        <span>{formatMoney(BASE_COPPER_PER_SECOND)} per second</span>
      </li>
      <li>
        <span>Villages (sent by convoy every 30 minutes)</span>
        <span>{formatMoney(Math.floor(fromVillages))} per second</span>
      </li>
    </ul>
  )
}
