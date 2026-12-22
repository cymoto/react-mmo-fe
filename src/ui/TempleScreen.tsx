import { LOCAL_PLAYER } from '../core/actions'
import type { Adventurer } from '../heroes/adventurers'
import { DEITIES, DEITY_IDS, type DeityId } from '../heroes/deities'
import { spellsOfSchool } from '../gear/storeSections'
import { NobodyHiredYet } from './NobodyHiredYet'
import { SpellForSale } from './SpellForSale'
import type { Game } from './useGame'
import { WalletLine } from './WalletLine'

/**
 * The temple, in two parts:
 * - Miracles: a store to teach miracles (only Heal for now).
 * - Faith: switch which deity each adventurer follows.
 * (Attribute points and respecs are in the Barracks.)
 */
export function TempleScreen({ game }: { game: Game }) {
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
function MiracleStore({ game }: { game: Game }) {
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
function FaithSection({ game }: { game: Game }) {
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
function FaithCard({ adventurer, game }: CardPartProps) {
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
function DeityPicker({ adventurer, game }: CardPartProps) {
  const choose = (deity: DeityId) =>
    game.send({ type: 'chooseDeity', adventurer: adventurer.id, deity, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      {DEITY_IDS.map((deity) => {
        const current = adventurer.deity === deity
        return (
          <button
            key={deity}
            type="button"
            className={current ? 'small-button small-button-picked' : 'small-button'}
            onClick={() => choose(deity)}
            disabled={current}
            title={DEITIES[deity].about}
          >
            {current ? `Follows ${DEITIES[deity].name}` : `Follow ${DEITIES[deity].name}`}
          </button>
        )
      })}
    </div>
  )
}
