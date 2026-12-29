/**
 * Levelling up one adventurer: buy attribute points, spend them on stats,
 * or pay for a respec. The Barracks shows these on an adventurer's page.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import type { Adventurer } from '../../heroes/adventurers'
import { formatMoney } from '../../economy/money'
import { STAT_INFO, STAT_NAMES } from '../../heroes/stats'
import { attributePointPrice, pointsAdded, respecPrice } from '../../heroes/temple'
import type { Game } from '../useGame'

interface Props {
  adventurer: Adventurer
  game: Game
}

export const LevelUpControls = ({ adventurer, game }: Props) => {
  return (
    <div className="card-controls">
      <BuyPoint adventurer={adventurer} game={game} />
      <SpendPoints adventurer={adventurer} game={game} />
      <Respec adventurer={adventurer} game={game} />
    </div>
  )
}

/** Pay for one more attribute point. The price goes up each time. */
const BuyPoint = ({ adventurer, game }: Props) => {
  const price = attributePointPrice(adventurer)
  const buy = () => game.send({ type: 'buyAttributePoint', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <span className="shop-detail">
        Attribute point: <strong>{formatMoney(price)}</strong>
      </span>
      <button type="button" className="small-button" onClick={buy} disabled={game.state.copper < price}>
        Buy
      </button>
    </div>
  )
}

/** One "+" button per stat, shown only while there are attribute points to spend. */
const SpendPoints = ({ adventurer, game }: Props) => {
  if (adventurer.attributePoints === 0) return null
  const spend = (stat: string) =>
    game.send({ type: 'spendAttributePoint', adventurer: adventurer.id, stat, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      {STAT_NAMES.map((stat) => (
        <button
          key={stat}
          type="button"
          className="small-button"
          onClick={() => spend(stat)}
          title={`Raise ${STAT_INFO[stat].label} by 1`}
        >
          +{STAT_INFO[stat].short}
        </button>
      ))}
    </div>
  )
}

/** Put stats back to how they started and get the added points back to spend again. */
const Respec = ({ adventurer, game }: Props) => {
  const price = respecPrice(adventurer)
  const added = pointsAdded(adventurer)
  const respec = () => game.send({ type: 'respec', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <span className="shop-detail">
        Respec ({added} points back): <strong>{formatMoney(price)}</strong>
      </span>
      <button type="button" className="small-button" onClick={respec} disabled={added === 0 || game.state.copper < price}>
        Respec
      </button>
    </div>
  )
}
