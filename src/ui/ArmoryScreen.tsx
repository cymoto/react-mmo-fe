import { LOCAL_PLAYER } from '../game/actions'
import { formatCoins } from '../game/coins'
import { gearPrice, type GearId } from '../game/gear'
import { gearCounts } from '../game/loadout'
import { GEAR_SECTIONS, gearInSection, spellsOfSchool } from '../game/storeSections'
import { GearItemDetails } from './GearItemDetails'
import { SpellForSale } from './SpellForSale'
import type { Game } from './useGame'

/**
 * The armory: buy weapons and armor, in sections (melee weapons, ranged
 * weapons, armor), and teach spells. Each item says how many you own and how
 * many of those are being worn. Bought items wait in the stash until you put
 * them on someone in the Loadout tab.
 */
export function ArmoryScreen({ game }: { game: Game }) {
  return (
    <section className="panel" aria-labelledby="armory-title">
      <h2 id="armory-title">Armory</h2>
      <p className="income">
        You have <strong>{formatCoins(game.state.copper)}</strong>
      </p>
      <p className="shop-detail">Put items on your adventurers in the Loadout tab.</p>
      {GEAR_SECTIONS.map((section) => (
        <div key={section.id}>
          <h3 className="section-title">{section.title}</h3>
          <ul className="shop-list">
            {gearInSection(section.id).map((id) => (
              <ItemForSale key={id} id={id} game={game} />
            ))}
          </ul>
        </div>
      ))}
      <h3 className="section-title">Spells</h3>
      <p className="shop-detail">Spells need Intelligence to learn and Agility to cast, and armor takes Agility away.</p>
      <ul className="shop-list">
        {spellsOfSchool('spell').map((spell) => (
          <SpellForSale key={spell} spell={spell} game={game} />
        ))}
      </ul>
    </section>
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
          Price: <strong>{formatCoins(price)}</strong>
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
