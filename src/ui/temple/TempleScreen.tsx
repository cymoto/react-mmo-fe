import { LOCAL_PLAYER } from '../../core/actions'
import type { Adventurer } from '../../heroes/adventurers'
import { DEITIES, DEITY_IDS, type DeityId } from '../../heroes/deities'
import { spellsOfSchool } from '../../gear/storeSections'
import { NobodyHiredYet } from '../shared/NobodyHiredYet'
import { SpellForSale } from '../shared/SpellForSale'
import type { Game } from '../useGame'
import { WalletLine } from '../shared/WalletLine'
import { classNames } from '../shared/classNames'

/**
 * The temple, in two parts:
 * - Miracles: a store to teach miracles (only Heal for now).
 * - Faith: switch which deity each adventurer follows.
 * (Attribute points and respecs are in the Barracks.)
 */
export const TempleScreen = ({ game }: { game: Game }) => {
  return (
    <section className="panel" aria-labelledby="temple-title">
      <h2 id="temple-title">Temple</h2>
      <WalletLine copper={game.state.copper} />
      <MiracleStore game={game} />
      <FaithSection game={game} />
    </section>
  )
}

/** Every miracle for sale, each with a Teach button per adventurer. */
const MiracleStore = ({ game }: { game: Game }) => {
  return (
    <>
      <h3 className="section-title">Miracles</h3>
      <p className="shop-detail">Miracles need Faith to learn and are paid for with Divinity.</p>
      <ul className="shop-list">
        {spellsOfSchool('miracle').map((spell) => (
          <SpellForSale key={spell} spell={spell} game={game} />
        ))}
      </ul>
    </>
  )
}

/** Each adventurer with a button per deity, to pick or switch who they follow. */
const FaithSection = ({ game }: { game: Game }) => {
  const { adventurers } = game.state
  return (
    <>
      <h3 className="section-title">Faith</h3>
      <p className="shop-detail">The first pick is free. Switching from one deity to another drops Faith to 0, and a respec can't bring it back.</p>
      {adventurers.length === 0 ? (
        <NobodyHiredYet />
      ) : (
        <ul className="shop-list">
          {adventurers.map((adventurer) => (
            <FaithCard key={adventurer.id} adventurer={adventurer} game={game} />
          ))}
        </ul>
      )}
    </>
  )
}

/** Props every part of a temple card takes. */
interface CardPartProps {
  adventurer: Adventurer
  game: Game
}

/** One adventurer's faith: their Faith stat, who they follow, and a button per deity. */
const FaithCard = ({ adventurer, game }: CardPartProps) => {
  return (
    <li className="shop-card">
      <span>
        <strong>{adventurer.name}</strong>{' '}
        <span className="shop-detail">
          Faith {adventurer.stats.faith} · {adventurer.deity ? `follows ${DEITIES[adventurer.deity].name}` : 'no deity yet'}
        </span>
      </span>
      <DeityPicker adventurer={adventurer} game={game} />
    </li>
  )
}

/** A button per deity. The current one is marked and can't be picked again. */
const DeityPicker = ({ adventurer, game }: CardPartProps) => {
  const choose = (deity: DeityId) => game.send({ type: 'chooseDeity', adventurer: adventurer.id, deity, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      {DEITY_IDS.map((deity) => (
        <DeityButton key={deity} deity={deity} isCurrent={adventurer.deity === deity} onChoose={() => choose(deity)} />
      ))}
    </div>
  )
}

/** "Follow Solara", or "Follows Solara" (greyed out) for the deity they already follow. Hovering says what the deity is about. */
const DeityButton = ({ deity, isCurrent, onChoose }: { deity: DeityId; isCurrent: boolean; onChoose: () => void }) => {
  const { name, about } = DEITIES[deity]
  return (
    <button
      type="button"
      className={classNames('small-button', isCurrent && 'small-button-picked')}
      onClick={onChoose}
      disabled={isCurrent}
      title={about}
    >
      {isCurrent ? `Follows ${name}` : `Follow ${name}`}
    </button>
  )
}
