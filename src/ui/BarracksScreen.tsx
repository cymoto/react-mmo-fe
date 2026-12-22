/**
 * The barracks: pick an adventurer, then level them up and change their gear.
 *
 * The first page lists every adventurer. Clicking one opens a page with just
 * them: buying and spending attribute points, a respec, and every item you
 * own to put on or take off. Items their stats are too low for are greyed
 * out. Which adventurer is open is screen state only (useState), not saved.
 */
import { useState } from 'react'
import { LOCAL_PLAYER } from '../core/actions'
import { findAdventurer, type Adventurer } from '../heroes/adventurers'
import { gearInfo } from '../gear/gear'
import { loadoutItems, type LoadoutItem } from '../gear/loadout'
import { AdventurerCard } from './AdventurerCard'
import { GearItemDetails } from './GearItemDetails'
import { LevelUpControls } from './LevelUpControls'
import type { Game } from './useGame'

export function BarracksScreen({ game }: { game: Game }) {
  const [openId, setOpenId] = useState<string | null>(null)
  // If the open adventurer was dismissed, this finds nobody and the list shows again.
  const open = openId ? findAdventurer(game.state.adventurers, openId) : undefined
  return (
    <section className="panel" aria-labelledby="barracks-title">
      <h2 id="barracks-title">Barracks</h2>
      {open ? (
        <AdventurerLoadout adventurer={open} game={game} onBack={() => setOpenId(null)} />
      ) : (
        <AdventurerPicker game={game} onPick={setOpenId} />
      )}
    </section>
  )
}

/** Every adventurer as a card with their gear. Clicking a card opens their loadout. */
function AdventurerPicker({ game, onPick }: { game: Game; onPick: (id: string) => void }) {
  const { adventurers } = game.state
  if (adventurers.length === 0) return <p className="shop-detail">Nobody yet. Hire someone at the inn.</p>
  return (
    <>
      <p className="shop-detail">Pick an adventurer to level them up or change their gear.</p>
      <ul className="adventurer-list">
        {adventurers.map((adventurer) => (
          <AdventurerCard key={adventurer.id} adventurer={adventurer} showGearArt onClick={() => onPick(adventurer.id)} />
        ))}
      </ul>
    </>
  )
}

/** One adventurer: levelling up, then every item you own, each with Equip or Take off. */
function AdventurerLoadout({ adventurer, game, onBack }: { adventurer: Adventurer; game: Game; onBack: () => void }) {
  const items = loadoutItems(game.state, adventurer)
  return (
    <>
      <button type="button" className="small-button" onClick={onBack}>
        ← All adventurers
      </button>
      <ul className="adventurer-list loadout-hero">
        <AdventurerCard adventurer={adventurer} showGearArt />
      </ul>
      <h3 className="section-title">Level up</h3>
      <LevelUpControls adventurer={adventurer} game={game} />
      <h3 className="section-title">Your items</h3>
      {items.length === 0 ? (
        <p className="shop-detail">You don't own any items yet. Buy some at the armory.</p>
      ) : (
        <ul className="shop-list">
          {items.map((item) => (
            <LoadoutRow key={item.id} item={item} adventurer={adventurer} game={game} />
          ))}
        </ul>
      )}
    </>
  )
}

/** One owned item for this adventurer. Greyed out when their stats are too low for it. */
function LoadoutRow({ item, adventurer, game }: { item: LoadoutItem; adventurer: Adventurer; game: Game }) {
  return (
    <li className={item.canUse ? 'shop-card' : 'shop-card item-unusable'}>
      <GearItemDetails id={item.id}>
        <p className="shop-detail">{whereItIs(item)}</p>
      </GearItemDetails>
      <LoadoutButton item={item} adventurer={adventurer} game={game} />
    </li>
  )
}

/** "1 spare · worn by Bo", or "Wearing it". */
function whereItIs(item: LoadoutItem): string {
  const parts: string[] = []
  if (item.wornIn === 'secondary') parts.push('Their secondary weapon')
  else if (item.wornIn) parts.push('Wearing it')
  parts.push(`${item.spare} spare`)
  if (item.wornByOthers.length > 0) parts.push(`worn by ${item.wornByOthers.join(', ')}`)
  return parts.join(' · ')
}

/**
 * Take off (if they wear it), Equip or As secondary (if a spare is free and they can use it),
 * or a greyed-out button saying why not. The rules refuse those equips too.
 */
function LoadoutButton({ item, adventurer, game }: { item: LoadoutItem; adventurer: Adventurer; game: Game }) {
  const send = (action: Record<string, unknown>) => game.send({ ...action, adventurer: adventurer.id, player: LOCAL_PLAYER } as never)
  if (item.wornIn) {
    return (
      <button type="button" className="small-button" onClick={() => send({ type: 'unequipGear', slot: item.wornIn })}>
        Take off
      </button>
    )
  }
  const label = !item.canUse ? 'Stats too low' : item.spare === 0 ? 'None spare' : 'Equip'
  const isWeapon = gearInfo(item.id).slot === 'weapon'
  return (
    <div className="button-column">
      <button type="button" className="buy-button" disabled={label !== 'Equip'} onClick={() => send({ type: 'equipGear', item: item.id })}>
        {label}
      </button>
      {/* A weapon can also be carried as the secondary one, to switch to in battle. */}
      {isWeapon && label === 'Equip' && (
        <button type="button" className="small-button" onClick={() => send({ type: 'equipGear', item: item.id, slot: 'secondary' })}>
          As secondary
        </button>
      )}
    </div>
  )
}
