import { LOCAL_PLAYER } from '../game/actions'
import { BUILDING_KINDS, BUILDINGS, nextBuildingCost, type BuildingKind } from '../game/buildings'
import { formatCoins } from '../game/coins'
import { CoinDisplay } from './CoinDisplay'
import type { Game } from './useGame'

/** The village: upgrade your village by buying buildings that raise your income. */
export function VillageScreen({ game }: { game: Game }) {
  return (
    <section className="panel" aria-labelledby="village-title">
      <h2 id="village-title">Village</h2>
      <CoinDisplay copper={game.state.copper} />
      <ul className="shop-list">
        {BUILDING_KINDS.map((kind) => (
          <BuildingCard key={kind} kind={kind} game={game} />
        ))}
      </ul>
    </section>
  )
}

/** One building for sale: how many you own, what it earns, its price and a Buy button. */
function BuildingCard({ kind, game }: { kind: BuildingKind; game: Game }) {
  const { state, send } = game
  const info = BUILDINGS[kind]
  const cost = nextBuildingCost(state, kind)
  const canAfford = state.copper >= cost
  const buy = () => send({ type: 'buyBuilding', building: kind, player: LOCAL_PLAYER })

  return (
    <li className="shop-card">
      <div>
        <h3>{info.name}</h3>
        <p className="shop-detail">Owned: {state.buildings[kind]}</p>
        <p className="shop-detail">Each earns {formatCoins(info.copperPerSecond)} per second</p>
        <p className="shop-detail">
          Price: <strong>{formatCoins(cost)}</strong>
        </p>
      </div>
      {/* The button is greyed out until you have enough coins. The rules also refuse a buy you can't afford. */}
      <button type="button" className="buy-button" onClick={buy} disabled={!canAfford}>
        Buy
      </button>
    </li>
  )
}
