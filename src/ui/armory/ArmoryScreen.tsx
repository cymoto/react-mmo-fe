import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { gearPrice, type GearId } from '../../gear/gear'
import { gearCounts } from '../../gear/loadout'
import { GEAR_SECTIONS, gearInSection } from '../../gear/storeSections'
import { GearItemDetails } from '../shared/GearItemDetails'
import type { Game } from '../useGame'
import { WalletLine } from '../shared/WalletLine'
import { AmuletsForSale } from './AmuletsForSale'

/**
 * The armory: buy weapons and armor, in sections (melee weapons, ranged
 * weapons, armor), and amulets (AmuletsForSale.tsx). Each item says how many you own and how many of those are
 * being worn. Bought items wait in the stash until you put them on someone
 * in the Barracks.
 */
export function ArmoryScreen({ game }: { game: Game }) {
  return (
    <section className="panel" aria-labelledby="armory-title">
      <h2 id="armory-title">Armory</h2>
      <WalletLine copper={game.state.copper} />
      <p className="shop-detail">Put items on your adventurers in the Barracks.</p>
      {GEAR_SECTIONS.map((section) => (
        <StoreSection key={section.id} title={section.title} items={gearInSection(section.id)} game={game} />
      ))}
      <AmuletsForSale game={game} />
    </section>
  )
}

/** One section of the store (like "Melee weapons"): a heading and every item in it. */
function StoreSection({ title, items, game }: { title: string; items: GearId[]; game: Game }) {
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

/** One item: its details, price, how many you own and have equipped, and a Buy button. */
function ItemForSale({ id, game }: { id: GearId; game: Game }) {
  const { state, send } = game
  const price = gearPrice(id)
  const { owned, equipped } = gearCounts(state, id)
  const buy = () => send({ type: 'buyGear', item: id, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <GearItemDetails id={id}>
        <p className="shop-detail">
          Price: <strong>{formatMoney(price)}</strong>
        </p>
        <p className="shop-detail">
          Owned: <strong>{owned}</strong> · Equipped: <strong>{equipped}</strong>
        </p>
      </GearItemDetails>
      <button type="button" className="buy-button" onClick={buy} disabled={state.copper < price}>
        Buy
      </button>
    </li>
  )
}
