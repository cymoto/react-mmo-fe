/**
 * The amulet picker in the Barracks: opens when you click an adventurer's Amulet slot.
 *
 * At the top, a button for each kind (Metal amulets: copper to gold; Gem amulets: onyx
 * to red diamond). Below, every tier of that kind with its picture, stat points and
 * price, and one button each:
 * - "Equip" when a spare one is in the amulet stash,
 * - "Buy and equip" when none is spare (greyed out with "Not enough money" when you can't pay),
 * - "Change stats" on the tier they're wearing.
 * Any of these opens the points spreader (AmuletSpreader.tsx) to choose the stats;
 * confirming there sends the actions. At the bottom: take the amulet off, or close.
 *
 * Which kind is picked, and which tier is being spread, is screen state only (useState).
 * The rules (which button, and why not) live in src/gear/amuletPicker.ts.
 */
import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import type { MoneyKind } from '../../config/money'
import { amuletName, amuletPoints, describeAmuletPoints, wornAmulet, type AmuletPoints, type AmuletTier } from '../../gear/amulets'
import { AMULET_KINDS, amuletOffer, startingAmuletKind, tiersOfKind, type AmuletChoice, type AmuletOffer } from '../../gear/amuletPicker'
import type { Adventurer } from '../../heroes/adventurers'
import { amuletArt } from '../art/art'
import { MoneyText } from '../shared/money/MoneyText'
import { ReasonNote } from '../shared/ReasonNote'
import { AmuletSpreader } from './AmuletSpreader'
import { classNames } from '../shared/classNames'
import type { Game } from '../useGame'

interface AmuletPickerProps {
  adventurer: Adventurer
  game: Game
  onClose: () => void
}

/** The tier whose points are being spread, and which button opened the spreader. */
interface Spreading {
  tier: AmuletTier
  choice: AmuletChoice
}

export const AmuletPicker = ({ adventurer, game, onClose }: AmuletPickerProps) => {
  // The kind starts on the kind of amulet they wear, so their own amulet is in view.
  const [kind, setKind] = useState<MoneyKind>(() => startingAmuletKind(adventurer))
  const [spreading, setSpreading] = useState<Spreading | null>(null)
  return (
    <div className="slot-picker" aria-label="Choose amulet">
      <h3 className="section-title">Amulet for {adventurer.name}</h3>
      {spreading ? (
        <SpreaderFor spreading={spreading} adventurer={adventurer} game={game} onDone={onClose} onBack={() => setSpreading(null)} />
      ) : (
        <>
          <KindButtons picked={kind} onPick={setKind} />
          <ul className="shop-list">
            {tiersOfKind(kind)
              .map((tier) => amuletOffer(game.state, adventurer, tier))
              .map((offer) => (
                <OfferRow key={offer.tier} offer={offer} onPick={() => setSpreading({ tier: offer.tier, choice: offer.choice })} />
              ))}
          </ul>
          <PickerFooter adventurer={adventurer} game={game} onClose={onClose} />
        </>
      )}
    </div>
  )
}

/** One button per kind (metal or gem). The picked one is lit up teal. */
const KindButtons = ({ picked, onPick }: { picked: MoneyKind; onPick: (kind: MoneyKind) => void }) => {
  return (
    <div className="slot-picker-kinds">
      {AMULET_KINDS.map((kind) => (
        <button key={kind.id} type="button" className={classNames('small-button', kind.id === picked && 'small-button-on')} aria-pressed={kind.id === picked} onClick={() => onPick(kind.id)}>
          {kind.title}
        </button>
      ))}
    </div>
  )
}

/** One tier: its picture, name, points, price and how many are spare, and its button. */
const OfferRow = ({ offer, onPick }: { offer: AmuletOffer; onPick: () => void }) => {
  return (
    <li className="shop-card">
      <div className="item-details">
        <img className="gear-art item-art" src={amuletArt(offer.tier)} alt="" />
        <div>
          <h3>{amuletName(offer.tier)}</h3>
          <p className="shop-detail">Amulet · {amuletPoints(offer.tier)} stat points you choose</p>
          <p className="shop-detail">
            Price: <MoneyText amount={offer.price} /> · Spare in the stash: <strong>{offer.spare}</strong>
          </p>
        </div>
      </div>
      <div className="slot-picker-action">
        <button type="button" className="buy-button" disabled={offer.reason !== null} onClick={onPick}>
          {buttonLabel(offer.choice)}
        </button>
        <ReasonNote reason={offer.reason} />
      </div>
    </li>
  )
}

/** The words on a tier's button. */
const buttonLabel = (choice: AmuletChoice): string => {
  if (choice === 'wearing') return 'Change stats'
  return choice === 'equip' ? 'Equip' : 'Buy and equip'
}

/**
 * The points spreader for the picked tier. Confirming sends the actions: Buy and equip
 * sends buyAmulet then equipAmulet (so the same rules check both steps), Equip sends
 * equipAmulet, and Change stats sends setAmuletPoints. Then the picker closes.
 */
const SpreaderFor = ({ spreading, adventurer, game, onDone, onBack }: { spreading: Spreading; adventurer: Adventurer; game: Game; onDone: () => void; onBack: () => void }) => {
  const { tier, choice } = spreading
  const isChange = choice === 'wearing'
  const confirm = (points: AmuletPoints) => {
    if (isChange) game.send({ type: 'setAmuletPoints', adventurer: adventurer.id, points, player: LOCAL_PLAYER })
    else putOn(game, adventurer, tier, points, choice === 'buyAndEquip')
    onDone()
  }
  const start = isChange ? (wornAmulet(adventurer)?.points ?? {}) : {}
  const label = isChange ? 'Save stats' : choice === 'equip' ? 'Equip' : 'Buy and equip'
  return <AmuletSpreader tier={tier} start={start} confirmLabel={label} onConfirm={confirm} onBack={onBack} />
}

/** Puts an amulet of this tier on the hero with these points, buying one first if none is spare. */
const putOn = (game: Game, adventurer: Adventurer, tier: AmuletTier, points: AmuletPoints, buyFirst: boolean): void => {
  if (buyFirst) game.send({ type: 'buyAmulet', tier, player: LOCAL_PLAYER })
  game.send({ type: 'equipAmulet', adventurer: adventurer.id, tier, points, player: LOCAL_PLAYER })
}

/** What the hero wears now and where its points go, a button to take it off, and Close. */
const PickerFooter = ({ adventurer, game, onClose }: AmuletPickerProps) => {
  const amulet = wornAmulet(adventurer)
  const takeOff = () => game.send({ type: 'unequipAmulet', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <>
      {amulet && (
        <p className="shop-detail">
          Wearing: <strong>{amuletName(amulet.tier)}</strong> ({describeAmuletPoints(amulet.points)})
        </p>
      )}
      <div className="slot-picker-footer">
        {amulet && (
          <button type="button" className="small-button" onClick={takeOff}>
            Take off {amuletName(amulet.tier)}
          </button>
        )}
        <button type="button" className="small-button" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  )
}
