import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { gearPrice, itemsInTier, type GearId, type GearTierId } from '../../gear/gear'
import { gearCounts } from '../../gear/loadout'
import { GEAR_SECTIONS, gearInSection } from '../../gear/storeSections'
import { canAfford } from '../../economy/wallet'
import { GearItemDetails } from '../shared/GearItemDetails'
import { MoneyText } from '../shared/money/MoneyText'
import { ReasonNote } from '../shared/ReasonNote'
import { TierPicker } from '../shared/TierPicker'
import type { Game } from '../useGame'
import { WalletLine } from '../shared/money/WalletLine'
import { AmuletsForSale } from './AmuletsForSale'

/**
 * The armory: buy weapons and armor, in sections (melee weapons, ranged
 * weapons, armor) and amulets (AmuletsForSale.tsx). A row of tier buttons at
 * the top picks the weapons' and armor's tier (Copper up to Red diamond, see
 * src/gear/gearTiers.ts), and every item is shown in that tier, with that
 * tier's own picture. Each item says how many you own and how many of
 * those are being worn. Bought items wait in the stash until you put them on
 * someone in the Barracks.
 */
export const ArmoryScreen = ({ game }: { game: Game }) => {
  // Which tier is shown is screen state only (useState): it starts on Copper, today's gear.
  const [tier, setTier] = useState<GearTierId>('copper')
  return (
    <section className="panel" aria-labelledby="armory-title">
      <h2 id="armory-title">Armory</h2>
      <WalletLine copper={game.state.copper} />
      <p className="shop-detail">Put items on your adventurers in the Barracks.</p>
      <TierPicker picked={tier} onPick={setTier} />
      {GEAR_SECTIONS.map((section) => (
        <StoreSection key={section.id} title={section.title} items={itemsInTier(gearInSection(section.id), tier)} game={game} />
      ))}
      <AmuletsForSale game={game} />
    </section>
  )
}

/** One section of the store (like "Melee weapons"): a heading and every item in it. */
const StoreSection = ({ title, items, game }: { title: string; items: GearId[]; game: Game }) => {
  return (
    <div>
      <h3 className="section-title">{title}</h3>
      <ul className="shop-list">
        {items.map((id) => (
          <ItemForSale key={id} id={id} game={game} />
        ))}
      </ul>
    </div>
  )
}

/** One item: its details, price, how many you own and have equipped, and a Buy button (greyed out, with why, when you can't pay). */
const ItemForSale = ({ id, game }: { id: GearId; game: Game }) => {
  const { state, send } = game
  const price = gearPrice(id)
  const affordable = canAfford(state, price)
  const { owned, equipped } = gearCounts(state, id)
  const buy = () => send({ type: 'buyGear', item: id, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <GearItemDetails id={id}>
        <p className="shop-detail">
          Price:{' '}
          <strong>
            <MoneyText amount={price} />
          </strong>
        </p>
        <p className="shop-detail">
          Owned: <strong>{owned}</strong> · Equipped: <strong>{equipped}</strong>
        </p>
      </GearItemDetails>
      <div className="slot-picker-action">
        <button type="button" className="buy-button" onClick={buy} disabled={!affordable}>
          Buy
        </button>
        <ReasonNote reason={affordable ? null : 'Not enough money'} />
      </div>
    </li>
  )
}
