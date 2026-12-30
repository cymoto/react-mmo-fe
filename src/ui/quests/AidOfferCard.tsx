/**
 * The aid quest's card on the quest board (see QuestScreen.tsx): "Valdor needs aid", whether
 * it goes by land, by sea or both (n: the card shows which), the food and medicine it needs,
 * the reward, and Start, greyed out with the reason when it can't start yet (not enough food
 * or medicine, or for a sea route no open port or crewed transport; see quests/aid/aidStart.ts).
 */
import { AID_ROUTE_LABELS } from '../../config/aidQuests'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { aidStartBlock, sailsBySea } from '../../quests/aid/aidStart'
import type { QuestOffer } from '../../quests/questBoard'
import type { Game } from '../useGame'

export const AidOfferCard = ({ offer, party, canStart, game }: { offer: QuestOffer; party: string[]; canStart: boolean; game: Game }) => {
  const aid = offer.aid!
  const start = () => game.send({ type: 'startQuest', offer: offer.id, party, player: LOCAL_PLAYER })
  // Why it can't start yet, like "Needs 60 more food", or null.
  const blocked = aidStartBlock(game.state, aid)
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md).
    <li className="shop-card aid-card" data-testid="quest-offer-aid">
      <div>
        <h3>
          {offer.name} <span className={`aid-route aid-route-${aid.route}`}>{AID_ROUTE_LABELS[aid.route]}</span>
        </h3>
        <p className="shop-detail">
          Needs <strong>{aid.cargo.food} food</strong> and <strong>{aid.cargo.medicine} medicine</strong> · {offer.stops} stops · CR {offer.challengeRating} · no boss
        </p>
        <p className="shop-detail">{routeLine(offer)}</p>
        <p className="shop-detail">
          Reward: <strong>{formatMoney(offer.reward.copper)}</strong> and <strong>{offer.reward.experience} experience</strong> each, maybe an item
        </p>
        {blocked && <p className="shop-detail aid-blocked">{blocked}</p>}
      </div>
      <button type="button" className="buy-button" data-testid="quest-start" onClick={start} disabled={!canStart || blocked !== null}>
        Start
      </button>
    </li>
  )
}

/** How the cargo travels, in a line. */
const routeLine = (offer: QuestOffer): string => {
  const aid = offer.aid!
  const carts = 'Your heroes guard its carts against raiders on the road.'
  if (!sailsBySea(aid)) return carts
  const ships = 'Your crewed ships in port sail with it (the transports carry it) and meet pirates twice at sea.'
  return aid.route === 'both' ? `${ships} Then ${carts.charAt(0).toLowerCase()}${carts.slice(1)}` : ships
}
