import { LOCAL_PLAYER } from '../core/actions'
import type { Adventurer } from '../heroes/adventurers'
import { formatCoins } from '../economy/coins'
import { DEITIES, DEITY_IDS, type DeityId } from '../heroes/deities'
import { spellsOfSchool } from '../gear/storeSections'
import { SpellForSale } from './SpellForSale'
import type { Game } from './useGame'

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
      <p className="income">
        You have <strong>{formatCoins(game.state.copper)}</strong>
      </p>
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
        <NobodyYet />
      ) : (
        <ul className="shop-list">
          {adventurers.map((adventurer) => (
            <li key={adventurer.id} className="shop-card">
              <span>
                <strong>{adventurer.name}</strong>{' '}
                <span className="shop-detail">
                  Faith {adventurer.stats.faith} · {adventurer.deity ? `follows ${DEITIES[adventurer.deity].name}` : 'no deity yet'}
                </span>
              </span>
              <DeityPicker adventurer={adventurer} game={game} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function NobodyYet() {
  return <p className="shop-detail">Nobody yet. Hire someone at the inn.</p>
}

/** Props every part of a temple card takes. */
interface CardPartProps {
  adventurer: Adventurer
  game: Game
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
