import type { ReactNode } from 'react'
import { LOCAL_PLAYER } from '../game/actions'
import type { Adventurer } from '../game/adventurers'
import { formatCoins } from '../game/coins'
import { describeBonus, GEAR_IDS, gearInfo, gearPrice, meetsNeeds, type GearId, type GearSlot } from '../game/gear'
import { STAT_INFO, type StatName } from '../game/stats'
import { AdventurerCard } from './AdventurerCard'
import { gearArt } from './art'
import type { Game } from './useGame'

/**
 * The armory: buy weapons and armor, then put them on adventurers.
 * Bought items wait in the stash until you equip them.
 */
export function ArmoryScreen({ game }: { game: Game }) {
  return (
    <section className="panel" aria-labelledby="armory-title">
      <h2 id="armory-title">Armory</h2>
      <p className="income">
        You have <strong>{formatCoins(game.state.copper)}</strong>
      </p>
      <ForSale game={game} />
      <Stash game={game} />
      <Wearing game={game} />
    </section>
  )
}

/** Every item the armory sells, with what it needs, what it gives and a Buy button. */
function ForSale({ game }: { game: Game }) {
  const { state, send } = game
  return (
    <>
      <h3 className="section-title">For sale</h3>
      <ul className="shop-list">
        {GEAR_IDS.map((id) => {
          const price = gearPrice(id)
          const buy = () => send({ type: 'buyGear', item: id, player: LOCAL_PLAYER })
          return (
            <li key={id} className="shop-card">
              <ItemDetails id={id}>
                <p className="shop-detail">
                  Price: <strong>{formatCoins(price)}</strong>
                </p>
              </ItemDetails>
              <button type="button" className="buy-button" onClick={buy} disabled={state.copper < price}>
                Buy
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** An item's picture, name, slot, bonus and needs. `children` adds extra lines (like the price). */
function ItemDetails({ id, children }: { id: GearId; children?: ReactNode }) {
  const info = gearInfo(id)
  return (
    <div className="item-details">
      <img className="gear-art item-art" src={gearArt(id)} alt="" />
      <div>
        <h3>{info.name}</h3>
        <p className="shop-detail">
          {info.slot === 'weapon' ? 'Weapon' : 'Armor'} · {describeBonus(id)}
        </p>
        <p className="shop-detail">Needs: {describeNeeds(id)}</p>
        {children}
      </div>
    </div>
  )
}

/** "Strength 3, Toughness 4", or "nothing" for items anyone can use. */
function describeNeeds(id: GearId): string {
  const needs = Object.entries(gearInfo(id).needs) as [StatName, number][]
  if (needs.length === 0) return 'nothing'
  return needs.map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`).join(', ')
}

/** Items you own that nobody is wearing. Each can be put on an adventurer whose stats are high enough. */
function Stash({ game }: { game: Game }) {
  const { state } = game
  // The same item can be in the stash more than once, so show each kind once with a count.
  const kinds = [...new Set(state.stash)]
  return (
    <>
      <h3 className="section-title">Stash</h3>
      {kinds.length === 0 ? (
        <p className="shop-detail">Nothing here. Items you buy wait here until you equip them.</p>
      ) : (
        <ul className="shop-list">
          {kinds.map((id) => (
            <li key={id} className="shop-card">
              <ItemDetails id={id}>
                <p className="shop-detail">Owned: {state.stash.filter((item) => item === id).length}</p>
              </ItemDetails>
              <EquipButtons id={id} game={game} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** One "Equip on <name>" button per adventurer. Greyed out for anyone whose stats are too low. */
function EquipButtons({ id, game }: { id: GearId; game: Game }) {
  const { state, send } = game
  if (state.adventurers.length === 0) return <p className="shop-detail">Hire someone at the inn first.</p>
  const equip = (adventurer: Adventurer) =>
    send({ type: 'equipGear', adventurer: adventurer.id, item: id, player: LOCAL_PLAYER })
  return (
    <div className="button-column">
      {state.adventurers.map((adventurer) => (
        <button
          key={adventurer.id}
          type="button"
          className="small-button"
          onClick={() => equip(adventurer)}
          disabled={!meetsNeeds(adventurer, id)}
          title={meetsNeeds(adventurer, id) ? undefined : `${adventurer.name}'s stats are too low`}
        >
          Equip on {adventurer.name}
        </button>
      ))}
    </div>
  )
}

/** Each adventurer with their two gear slots and a Take off button for anything they wear. */
function Wearing({ game }: { game: Game }) {
  const { state } = game
  return (
    <>
      <h3 className="section-title">Your adventurers</h3>
      {state.adventurers.length === 0 ? (
        <p className="shop-detail">Nobody yet. Hire someone at the inn.</p>
      ) : (
        <ul className="adventurer-list">
          {state.adventurers.map((adventurer) => (
            <AdventurerCard key={adventurer.id} adventurer={adventurer} showGearArt>
              <div className="card-controls">
                <SlotRow adventurer={adventurer} slot="weapon" game={game} />
                <SlotRow adventurer={adventurer} slot="armor" game={game} />
              </div>
            </AdventurerCard>
          ))}
        </ul>
      )}
    </>
  )
}

/** One gear slot: what's in it, and a button to take it off. */
function SlotRow({ adventurer, slot, game }: { adventurer: Adventurer; slot: GearSlot; game: Game }) {
  const item = adventurer.gear[slot]
  const takeOff = () => game.send({ type: 'unequipGear', adventurer: adventurer.id, slot, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <span className="shop-detail">
        {slot === 'weapon' ? 'Weapon' : 'Armor'}: <strong>{item ? gearInfo(item).name : 'none'}</strong>
      </span>
      {item && (
        <button type="button" className="small-button" onClick={takeOff}>
          Take off
        </button>
      )}
    </div>
  )
}
