/**
 * The Bazaar (a Unit management tab, n): where usable items are bought: the potion, holy
 * water and the mana potion. Each item shows its picture, its Defensive or Offensive tag, what it does, its price
 * (holy water and the mana potion also cost a supply from the kingdom's supplies: reverence or
 * magic crystals), how many are spare and how many your heroes carry, and a Buy button (greyed out,
 * with why, when you can't pay). A bought item waits in the item stash until you
 * give it to someone in the Barracks.
 *
 * The rules are in src/items/bazaar.ts; the numbers in src/config/items.ts.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { ITEMS } from '../../config/items'
import { whyCantBuy } from '../../items/bazaar'
import { itemCounts } from '../../items/inventory'
import { ITEM_IDS, itemName, itemPrice, itemSupplyText, type ItemId } from '../../items/items'
import { itemArt } from '../art/art'
import { ItemTagLabel } from '../shared/ItemTagLabel'
import { MoneyText } from '../shared/money/MoneyText'
import { ReasonNote } from '../shared/ReasonNote'
import { WalletLine } from '../shared/money/WalletLine'
import type { Game } from '../useGame'

export const BazaarScreen = ({ game }: { game: Game }) => {
  return (
    <section className="panel" aria-labelledby="bazaar-title">
      <h2 id="bazaar-title">Bazaar</h2>
      <WalletLine copper={game.state.copper} />
      <p className="shop-detail">Give items to your adventurers in the Barracks. They can carry as many as you like, and use them in battle from the Item choice.</p>
      <ul className="shop-list">
        {ITEM_IDS.map((item) => (
          <ItemForSale key={item} item={item} game={game} />
        ))}
      </ul>
    </section>
  )
}

/** One item for sale: its picture, name, what it does, price, how many you have, and a Buy button. */
const ItemForSale = ({ item, game }: { item: ItemId; game: Game }) => {
  const price = itemPrice(item)
  const reason = whyCantBuy(game.state, item)
  const supply = itemSupplyText(item)
  const { spare, carried } = itemCounts(game.state, item)
  const buy = () => game.send({ type: 'buyItem', item, player: LOCAL_PLAYER })
  return (
    // data-testid is for the smoke tests (see smoke/README.md).
    <li className="shop-card" data-testid={`bazaar-${item}`}>
      <div className="item-details">
        <img className="gear-art item-art" src={itemArt(item)} alt="" />
        <div>
          <h3>
            {itemName(item)}
            <ItemTagLabel item={item} />
          </h3>
          <p className="shop-detail">{ITEMS[item].blurb}. Using one doesn't end the hero's turn.</p>
          <p className="shop-detail">
            Price: <MoneyText amount={price} />
            {supply && <> + {supply}</>}
          </p>
          <p className="shop-detail">
            Spare: <strong>{spare}</strong> · Carried by heroes: <strong>{carried}</strong>
          </p>
        </div>
      </div>
      <div className="slot-picker-action">
        <button type="button" className="buy-button" onClick={buy} disabled={reason !== null}>
          Buy
        </button>
        <ReasonNote reason={reason} />
      </div>
    </li>
  )
}
