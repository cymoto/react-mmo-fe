/**
 * A unique hero's gear in the Barracks (like Noelani's twin pistols and outfit).
 *
 * Their gear is their own: it can't be swapped, sold or taken off, so instead of the usual
 * slot buttons (which open the gear picker) these are plain cards marked "Locked". Under them
 * an Upgrade button pays for the next gear level (both items go up together), with its price
 * on the button; at the top level it says so instead. The rules are in src/uniqueHeroes/uniqueGear.ts.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { canAfford } from '../../economy/wallet'
import type { Adventurer } from '../../heroes/adventurers'
import { nextUniqueGearUpgrade, uniqueGearLines, type UniqueGearLine } from '../../uniqueHeroes/uniqueGear'
import type { Game } from '../useGame'
import './uniqueGear.css'

export const UniqueGearSlots = ({ adventurer, game }: { adventurer: Adventurer; game: Game }) => {
  const lines = uniqueGearLines(adventurer)
  if (!lines) return null
  return (
    <>
      <p className="shop-detail">This is {adventurer.name}’s own gear: it can’t be swapped, only upgraded.</p>
      <div className="gear-slots">
        <LockedSlot title="Weapon" line={lines.weapon} />
        <LockedSlot title="Armor" line={lines.armor} />
      </div>
      <UpgradeButton adventurer={adventurer} game={game} />
    </>
  )
}

/** One locked item: what it's for, its name and level, and what it does. */
const LockedSlot = ({ title, line }: { title: string; line: UniqueGearLine }) => {
  return (
    <div className="gear-slot gear-slot-locked" aria-label={`${title}: ${line.name}, locked`}>
      <span className="gear-art gear-art-empty" />
      <span>
        <span className="gear-slot-name">{title}</span> <span className="gear-slot-lock">Locked</span>
        <br />
        {line.name}
        <br />
        <span className="shop-detail">{line.detail}</span>
      </span>
    </div>
  )
}

/** "Upgrade to level 3 (…)", greyed out when the player can't pay; nothing to buy at the top level. */
const UpgradeButton = ({ adventurer, game }: { adventurer: Adventurer; game: Game }) => {
  const upgrade = nextUniqueGearUpgrade(adventurer)
  if (!upgrade) return <p className="shop-detail">Their gear is at the top level.</p>
  const affordable = canAfford(game.state, upgrade.price)
  const send = () => game.send({ type: 'upgradeUniqueGear', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <div className="unique-gear-upgrade">
      <button type="button" className="buy-button" disabled={!affordable} onClick={send}>
        Upgrade to level {upgrade.level} ({formatMoney(upgrade.price)})
      </button>
      {!affordable && <span className="shop-detail">Not enough money</span>}
    </div>
  )
}
