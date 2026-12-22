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

/** "While you were away" report: copper earned, convoys and their supplies, and raids. Shown until the player presses OK. */
function AwayNotice({ earnings, onDismiss }: { earnings: AwayEarnings; onDismiss: () => void }) {
  return (
    <div className="away-notice" role="status">
      <p>
        While you were away ({formatDuration(earnings.seconds)}) you earned{' '}
        <strong>{formatCoins(earnings.copper)}</strong>.
      </p>
      <AwaySupplies earnings={earnings} />
      <AwayEvents lines={awayEventLines(earnings)} />
      <button type="button" className="small-button" onClick={onDismiss}>
        OK
      </button>
    </div>
  )
}

/** The supplies the convoys brought, as icons with amounts (only the kinds that came in). */
function AwaySupplies({ earnings }: { earnings: AwayEarnings }) {
  const brought = SUPPLY_KINDS.filter((kind) => earnings.supplies[kind] > 0)
  if (brought.length === 0) return null
  return (
    <p className="shop-detail" aria-label="Supplies brought in">
      Convoys brought:{' '}
      {brought.map((kind) => (
        <ResourceAmount key={kind} kind={kind} amount={earnings.supplies[kind]} />
      ))}
    </p>
  )
}

/** The list of what happened on the map, or nothing when nothing did. */
function AwayEvents({ lines }: { lines: string[] }) {
  if (lines.length === 0) return null
  return (
    <ul className="away-events">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

/** One plain line for each kind of thing that happened, like "3 convoys arrived." Kinds that didn't happen are left out. */
function awayEventLines(earnings: AwayEarnings): string[] {
  const lines: string[] = []
  if (earnings.convoys > 0) lines.push(`${countOf(earnings.convoys, 'convoy')} arrived.`)
  if (earnings.robbed > 0) lines.push(`${countOf(earnings.robbed, 'convoy was', 'convoys were')} robbed on the road.`)
  if (earnings.raidsBeaten > 0) lines.push(`Your villages beat off ${countOf(earnings.raidsBeaten, 'raid')}.`)
  if (earnings.raidsLost > 0) lines.push(`Raiders emptied a village's store ${countOf(earnings.raidsLost, 'time')}.`)
  return lines
}

/** "1 convoy" or "3 convoys". */
function countOf(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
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
