/**
 * The items picker in the Barracks: opens when you click an adventurer's Items slot.
 *
 * One row per item (the potion, holy water and the mana potion): its picture, its Defensive or Offensive tag, what it does, how many they
 * carry and how many are spare, and two buttons:
 * - "Give one" hands them a spare one ("Buy and give" when none is spare: it buys one at
 *   the Bazaar's price first, greyed out with "Not enough money" or "Not enough reverence" when you can't pay),
 * - "Take one back" puts one of theirs back with the spare ones.
 * There's no limit on how many items one hero carries (n). While the hero is away (on a
 * quest, or at sea captaining a ship) both are greyed out with why.
 *
 * The rules (which button, and why not) live in src/items/itemPicker.ts.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { ITEMS } from '../../config/items'
import type { Adventurer } from '../../heroes/adventurers'
import { itemOffer, type ItemOffer } from '../../items/itemPicker'
import { ITEM_IDS, itemName, itemSupplyText } from '../../items/items'
import { itemArt } from '../art/art'
import { ItemTagLabel } from '../shared/ItemTagLabel'
import { MoneyText } from '../shared/money/MoneyText'
import { ReasonNote } from '../shared/ReasonNote'
import type { Game } from '../useGame'

interface ItemPickerProps {
  adventurer: Adventurer
  game: Game
  onClose: () => void
}

export const ItemPicker = ({ adventurer, game, onClose }: ItemPickerProps) => {
  return (
    <div className="slot-picker" aria-label="Choose items">
      <h3 className="section-title">Items for {adventurer.name}</h3>
      <ul className="shop-list">
        {ITEM_IDS.map((item) => (
          <OfferRow key={item} offer={itemOffer(game.state, adventurer, item)} adventurer={adventurer} game={game} />
        ))}
      </ul>
      <div className="slot-picker-footer">
        <button type="button" className="small-button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}

/** One item: its picture, what it does, how many they carry and how many are spare, and its two buttons. */
const OfferRow = ({ offer, adventurer, game }: { offer: ItemOffer; adventurer: Adventurer; game: Game }) => {
  const { item } = offer
  const give = () => {
    // Buy and give buys one into the stash first, so the same rules check both steps.
    if (offer.give === 'buyAndGive') game.send({ type: 'buyItem', item, player: LOCAL_PLAYER })
    game.send({ type: 'giveItem', adventurer: adventurer.id, item, player: LOCAL_PLAYER })
  }
  const takeBack = () => game.send({ type: 'takeItem', adventurer: adventurer.id, item, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <div className="item-details">
        <img className="gear-art item-art" src={itemArt(item)} alt="" />
        <div>
          <h3>
            {itemName(item)}
            <ItemTagLabel item={item} />
          </h3>
          <p className="shop-detail">{ITEMS[item].blurb}</p>
          <p className="shop-detail">
            Carrying: <strong>{offer.carrying}</strong> · Spare: <strong>{offer.spare}</strong>
            {offer.give === 'buyAndGive' && (
              <>
                {' '}
                · Price: <MoneyText amount={offer.price} />
                {itemSupplyText(item) && <> + {itemSupplyText(item)}</>}
              </>
            )}
          </p>
        </div>
      </div>
      <div className="slot-picker-action">
        <button type="button" className="buy-button" disabled={offer.giveReason !== null} onClick={give}>
          {offer.give === 'give' ? 'Give one' : 'Buy and give'}
        </button>
        <ReasonNote reason={offer.giveReason} />
        <button type="button" className="small-button" disabled={offer.takeReason !== null} onClick={takeBack}>
          Take one back
        </button>
        <ReasonNote reason={offer.takeReason === 'Carries none' ? null : offer.takeReason} />
      </div>
    </li>
  )
}
