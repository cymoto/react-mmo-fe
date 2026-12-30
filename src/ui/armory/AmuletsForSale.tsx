import { LOCAL_PLAYER } from '../../core/actions'
import { canAfford } from '../../economy/wallet'
import { amuletName, amuletPoints, amuletPrice, type AmuletTier } from '../../gear/amulets'
import { AMULET_KINDS, tiersOfKind } from '../../gear/amuletPicker'
import { amuletCounts } from '../../gear/amuletShop'
import { amuletArt } from '../art/art'
import { MoneyText } from '../shared/money/MoneyText'
import { ReasonNote } from '../shared/ReasonNote'
import type { Game } from '../useGame'

/**
 * The Armory's amulets: every tier, metals first then gems, each with its picture,
 * stat points, price (in its own metal or gem), how many you own and wear, and a Buy
 * button. A bought amulet waits in the amulet stash; you choose its stats when you
 * put it on someone in the Barracks.
 */
export const AmuletsForSale = ({ game }: { game: Game }) => {
  return (
    <>
      {AMULET_KINDS.map((kind) => (
        <div key={kind.id}>
          <h3 className="section-title">{kind.title}</h3>
          <ul className="shop-list">
            {tiersOfKind(kind.id).map((tier) => (
              <AmuletForSale key={tier} tier={tier} game={game} />
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

/** One amulet tier for sale. Its Buy button is greyed out when you can't pay. */
const AmuletForSale = ({ tier, game }: { tier: AmuletTier; game: Game }) => {
  const price = amuletPrice(tier)
  const { owned, equipped } = amuletCounts(game.state, tier)
  const affordable = canAfford(game.state, price)
  const buy = () => game.send({ type: 'buyAmulet', tier, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <div className="item-details">
        <img className="gear-art item-art" src={amuletArt(tier)} alt="" />
        <div>
          <h3>{amuletName(tier)}</h3>
          <p className="shop-detail">Amulet · {amuletPoints(tier)} stat points you choose</p>
          <p className="shop-detail">
            Price: <MoneyText amount={price} />
          </p>
          <p className="shop-detail">
            Owned: <strong>{owned}</strong> · Equipped: <strong>{equipped}</strong>
          </p>
        </div>
      </div>
      <div className="slot-picker-action">
        <button type="button" className="buy-button" onClick={buy} disabled={!affordable}>
          Buy
        </button>
        <ReasonNote reason={affordable ? null : 'Not enough money'} />
      </div>
    </li>
  )
}
