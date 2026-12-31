/**
 * The barracks: pick an adventurer, then level them up and change their gear.
 *
 * The first page lists every adventurer. Clicking one opens a page with just
 * them: their weapon, armor and amulet slots, then buying and spending attribute
 * points and a respec. Clicking a slot opens the gear picker (SlotPicker.tsx):
 * pick a kind (like Melee or Ranged), then Equip a free item from the stash
 * or Buy and equip one right there. The amulet slot opens the amulet picker
 * (AmuletPicker.tsx), which also asks which stats the amulet's points go into. The Items
 * slot opens the items picker (ItemPicker.tsx): give them potions from the Bazaar, as many
 * as you like, or take some back. Which adventurer and slot are open is
 * screen state only (useState), not saved. A unique hero (like Noelani) shows their own
 * gear locked, with an Upgrade button, instead of weapon and armor slots (UniqueGearSlots.tsx).
 */
import { useState } from 'react'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import { isPlayerHero } from '../../heroes/playerCharacter'
import { EQUIP_SLOTS, gearInfo, type EquipSlot } from '../../gear/gear'
import { GearPicture } from '../shared/GearPicture'
import { amuletArt, itemArt } from '../art/art'
import { amuletName, describeAmuletPoints, wornAmulet } from '../../gear/amulets'
import { AdventurerCard } from '../shared/AdventurerCard'
import { WalletLine } from '../shared/money/WalletLine'
import { LevelUpControls } from './LevelUpControls'
import { SlotPicker } from './SlotPicker'
import { AmuletPicker } from './AmuletPicker'
import { ItemPicker } from './ItemPicker'
import { bagLines, describeBag } from '../../items/items'
import { NobodyHiredYet } from '../shared/NobodyHiredYet'
import type { Game } from '../useGame'
import { classNames } from '../shared/classNames'
import { hasUniqueGear } from '../../uniqueHeroes/uniqueGear'
import { UniqueGearSlots } from '../uniqueHeroes/UniqueGearSlots'
import { ScoutingMark } from '../expeditions/ScoutingMark'

export const BarracksScreen = ({ game }: { game: Game }) => {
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
const AdventurerPicker = ({ game, onPick }: { game: Game; onPick: (id: string) => void }) => {
  const { adventurers } = game.state
  if (adventurers.length === 0) return <NobodyHiredYet />
  return (
    <>
      <p className="shop-detail">Pick an adventurer to level them up or change their gear.</p>
      <ul className="adventurer-list">
        {adventurers.map((adventurer) => (
          <AdventurerCard
            key={adventurer.id}
            adventurer={adventurer}
            showGearArt
            isYou={isPlayerHero(game.state, adventurer.id)}
            nameTag={<ScoutingMark state={game.state} heroId={adventurer.id} />}
            onClick={() => onPick(adventurer.id)}
          />
        ))}
      </ul>
    </>
  )
}

/** A slot on the loadout page: weapon, armor, the amulet or the items (the last two have pickers of their own). */
type LoadoutSlot = EquipSlot | 'amulet' | 'items'

/**
 * One adventurer: their weapon, armor, amulet and items slots, then levelling up.
 * Clicking a slot opens its picker under the slots (clicking it again closes it).
 */
const AdventurerLoadout = ({ adventurer, game, onBack }: { adventurer: Adventurer; game: Game; onBack: () => void }) => {
  const [openSlot, setOpenSlot] = useState<LoadoutSlot | null>(null)
  const toggle = (slot: LoadoutSlot) => setOpenSlot(openSlot === slot ? null : slot)
  return (
    <>
      <button type="button" className="small-button" onClick={onBack}>
        ← All adventurers
      </button>
      <ul className="adventurer-list loadout-hero">
        <AdventurerCard adventurer={adventurer} showGearArt isYou={isPlayerHero(game.state, adventurer.id)} nameTag={<ScoutingMark state={game.state} heroId={adventurer.id} />} />
      </ul>
      <h3 className="section-title">Gear</h3>
      <WalletLine copper={game.state.copper} />
      {hasUniqueGear(adventurer) && <UniqueGearSlots adventurer={adventurer} game={game} />}
      <p className="shop-detail">Click a slot to change what's in it.</p>
      <div className="gear-slots">
        {/* A unique hero's weapon and armor are locked (shown above), so only the other slots show. */}
        {!hasUniqueGear(adventurer) &&
          EQUIP_SLOTS.map((slot) => <SlotButton key={slot} adventurer={adventurer} slot={slot} open={openSlot === slot} onClick={() => toggle(slot)} />)}
        <AmuletSlotButton adventurer={adventurer} open={openSlot === 'amulet'} onClick={() => toggle('amulet')} />
        <ItemsSlotButton adventurer={adventurer} open={openSlot === 'items'} onClick={() => toggle('items')} />
      </div>
      {openSlot === 'amulet' && <AmuletPicker adventurer={adventurer} game={game} onClose={() => setOpenSlot(null)} />}
      {openSlot === 'items' && <ItemPicker adventurer={adventurer} game={game} onClose={() => setOpenSlot(null)} />}
      {(openSlot === 'weapon' || openSlot === 'armor') && <SlotPicker key={openSlot} adventurer={adventurer} slot={openSlot} game={game} onClose={() => setOpenSlot(null)} />}
      <h3 className="section-title">Level up</h3>
      <LevelUpControls adventurer={adventurer} game={game} />
    </>
  )
}

/** One slot as a big button: the picture and name of what's in it, or "empty". Lit up teal while its picker is open. */
const SlotButton = ({ adventurer, slot, open, onClick }: { adventurer: Adventurer; slot: EquipSlot; open: boolean; onClick: () => void }) => {
  const item = adventurer.gear[slot]
  return (
    <button type="button" className={classNames('gear-slot', open && 'gear-slot-open')} aria-expanded={open} onClick={onClick}>
      {item ? <GearPicture id={item} /> : <span className="gear-art gear-art-empty" />}
      <span>
        <span className="gear-slot-name">{slot === 'weapon' ? 'Weapon' : 'Armor'}</span>
        <br />
        {item ? gearInfo(item).name : 'empty'}
      </span>
    </button>
  )
}

/** The amulet slot as a big button, like the others: the amulet's picture, name and where its points go, or "empty". */
const AmuletSlotButton = ({ adventurer, open, onClick }: { adventurer: Adventurer; open: boolean; onClick: () => void }) => {
  const amulet = wornAmulet(adventurer)
  return (
    <button type="button" className={classNames('gear-slot', open && 'gear-slot-open')} aria-expanded={open} onClick={onClick}>
      {amulet ? <img className="gear-art" src={amuletArt(amulet.tier)} alt="" /> : <span className="gear-art gear-art-empty" />}
      <span>
        <span className="gear-slot-name">Amulet</span>
        <br />
        {amulet ? `${amuletName(amulet.tier)} (${describeAmuletPoints(amulet.points)})` : 'empty'}
      </span>
    </button>
  )
}

/** The items slot as a big button, like the others: the first item's picture and everything they carry ("Potion ×2"), or "none". */
const ItemsSlotButton = ({ adventurer, open, onClick }: { adventurer: Adventurer; open: boolean; onClick: () => void }) => {
  const first = bagLines(adventurer.items)[0]
  return (
    <button type="button" className={classNames('gear-slot', open && 'gear-slot-open')} aria-expanded={open} onClick={onClick}>
      {first ? <img className="gear-art" src={itemArt(first.item)} alt="" /> : <span className="gear-art gear-art-empty" />}
      <span>
        <span className="gear-slot-name">Items</span>
        <br />
        {describeBag(adventurer.items)}
      </span>
    </button>
  )
}
