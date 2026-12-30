/**
 * The gear picker in the Barracks: opens when you click an adventurer's
 * weapon slot or armor slot.
 *
 * At the top, buttons for each kind of item (Melee / Ranged weapons, or
 * Light / Medium / Heavy armor and Robes and cloth), and a row of tier buttons
 * (Copper up to Red diamond, see src/gear/gearTiers.ts). Below, every item of the
 * picked kind in the picked tier with its stats, needs and price, and one button each:
 * - "Equip" when a free copy is in the stash,
 * - "Buy and equip" (with the price) when none is free,
 * - greyed out with the reason beside it ("Stats too low", "Not enough money").
 * At the bottom: take off what they wear in this slot, or close the picker.
 *
 * Which kind and tier are picked is screen state only (useState). The rules (which
 * button, and why not) live in src/gear/slotPicker.ts.
 */
import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import type { Adventurer } from '../../heroes/adventurers'
import { gearInfo, type EquipSlot, type GearId, type GearTierId } from '../../gear/gear'
import { gearOfKind, kindsForSlot, slotOffer, startingKind, startingTier, type GearKind, type SlotOffer } from '../../gear/slotPicker'
import { MoneyText } from '../shared/money/MoneyText'
import { TierPicker } from '../shared/TierPicker'
import { GearItemDetails } from '../shared/GearItemDetails'
import { ReasonNote } from '../shared/ReasonNote'
import { classNames } from '../shared/classNames'
import type { Game } from '../useGame'

interface SlotPickerProps {
  adventurer: Adventurer
  slot: EquipSlot
  game: Game
  onClose: () => void
}

export const SlotPicker = ({ adventurer, slot, game, onClose }: SlotPickerProps) => {
  // The kind starts on whatever they wear in this slot, so their own item is in view.
  const [kind, setKind] = useState<GearKind>(() => startingKind(adventurer, slot))
  // The tier starts on the tier of what they wear (Copper if nothing).
  const [tier, setTier] = useState<GearTierId>(() => startingTier(adventurer, slot))
  return (
    <div className="slot-picker" aria-label={`Choose ${slotName(slot).toLowerCase()}`}>
      <h3 className="section-title">
        {slotName(slot)} for {adventurer.name}
      </h3>
      <KindButtons slot={slot} picked={kind} onPick={setKind} />
      <TierPicker picked={tier} onPick={setTier} />
      <ul className="shop-list">
        {gearOfKind(kind, tier).map((item) => (
          <OfferRow key={item} offer={slotOffer(game.state, adventurer, item)} adventurer={adventurer} game={game} onDone={onClose} />
        ))}
      </ul>
      <PickerFooter adventurer={adventurer} slot={slot} game={game} onClose={onClose} />
    </div>
  )
}

/** "Weapon" or "Armor". */
const slotName = (slot: EquipSlot): string => {
  return slot === 'weapon' ? 'Weapon' : 'Armor'
}

/** One button per kind of item for this slot. The picked one is lit up teal. */
const KindButtons = ({ slot, picked, onPick }: { slot: EquipSlot; picked: GearKind; onPick: (kind: GearKind) => void }) => {
  return (
    <div className="slot-picker-kinds">
      {kindsForSlot(slot).map((kind) => (
        <button
          key={kind.id}
          type="button"
          className={classNames('small-button', kind.id === picked && 'small-button-on')}
          aria-pressed={kind.id === picked}
          onClick={() => onPick(kind.id)}
        >
          {kind.title}
        </button>
      ))}
    </div>
  )
}

/** One item of the picked kind: its details, how many are free, and its button. Greyed out when their stats are too low. */
const OfferRow = ({ offer, adventurer, game, onDone }: { offer: SlotOffer; adventurer: Adventurer; game: Game; onDone: () => void }) => {
  return (
    <li className={classNames('shop-card', offer.reason === 'Stats too low' && 'item-unusable')}>
      <GearItemDetails id={offer.item}>
        <p className="shop-detail">
          Price:{' '}
          <strong>
            <MoneyText amount={offer.price} />
          </strong>{' '}
          · Free in the stash: <strong>{offer.spare}</strong>
        </p>
      </GearItemDetails>
      <div className="slot-picker-action">
        <OfferButton offer={offer} adventurer={adventurer} game={game} onDone={onDone} />
        <ReasonNote reason={offer.reason} />
      </div>
    </li>
  )
}

/**
 * The item's button. Buy and equip sends the armory's own buyGear action and
 * then equipGear, one after the other, so the same rules check both steps.
 * After putting an item on, the picker closes and the slot shows the new item.
 */
const OfferButton = ({ offer, adventurer, game, onDone }: { offer: SlotOffer; adventurer: Adventurer; game: Game; onDone: () => void }) => {
  if (offer.choice === 'wearing') return <span className="shop-detail">Wearing it</span>
  const putOn = () => {
    if (offer.choice === 'buyAndEquip') buyOne(game, offer.item)
    equipOn(game, adventurer, offer.item)
    onDone()
  }
  const label = offer.choice === 'equip' ? 'Equip' : `Buy and equip (${formatMoney(offer.price)})`
  return (
    <button type="button" className="buy-button" disabled={offer.reason !== null} onClick={putOn}>
      {label}
    </button>
  )
}

/** Buys one copy into the stash, the same way the armory's Buy button does. */
const buyOne = (game: Game, item: GearId): void => {
  game.send({ type: 'buyGear', item, player: LOCAL_PLAYER })
}

/** Moves one copy from the stash onto the adventurer, in the item's own slot. */
const equipOn = (game: Game, adventurer: Adventurer, item: GearId): void => {
  game.send({ type: 'equipGear', adventurer: adventurer.id, item, slot: gearInfo(item).slot, player: LOCAL_PLAYER })
}

/** Take off what they wear in this slot (if anything), and Close. */
const PickerFooter = ({ adventurer, slot, game, onClose }: SlotPickerProps) => {
  const worn = adventurer.gear[slot]
  const takeOff = () => game.send({ type: 'unequipGear', adventurer: adventurer.id, slot, player: LOCAL_PLAYER })
  return (
    <div className="slot-picker-footer">
      {worn && (
        <button type="button" className="small-button" onClick={takeOff}>
          Take off {gearInfo(worn).name}
        </button>
      )}
      <button type="button" className="small-button" onClick={onClose}>
        Close
      </button>
    </div>
  )
}
