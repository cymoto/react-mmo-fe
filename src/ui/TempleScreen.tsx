import { LOCAL_PLAYER } from '../game/actions'
import type { Adventurer } from '../game/adventurers'
import { formatCoins } from '../game/coins'
import { SPELL_IDS, SPELLS, type SpellId } from '../game/battle/spells'
import { DEITIES, DEITY_IDS, type DeityId } from '../game/deities'
import { canLearn, spellPrice } from '../game/spellbook'
import { STAT_INFO, STAT_NAMES, type StatName } from '../game/stats'
import { attributePointPrice, pointsAdded, respecPrice } from '../game/temple'
import { AdventurerCard } from './AdventurerCard'
import type { Game } from './useGame'

/**
 * The temple: for each adventurer, buy and spend attribute points,
 * pick a deity, learn spells and miracles, or pay for a respec.
 */
export function TempleScreen({ game }: { game: Game }) {
  const { state } = game
  return (
    <section className="panel" aria-labelledby="temple-title">
      <h2 id="temple-title">Temple</h2>
      <p className="income">
        You have <strong>{formatCoins(state.copper)}</strong>
      </p>
      <p className="shop-detail">Switching from one deity to another drops Faith to 0, and a respec can't bring it back.</p>
      <p className="shop-detail">
        Spells need Intelligence to learn and Agility to cast, and armor takes Agility away. Miracles need Faith to learn.
      </p>
      {state.adventurers.length === 0 ? (
        <p className="shop-detail">Nobody yet. Hire someone at the inn.</p>
      ) : (
        <ul className="adventurer-list">
          {state.adventurers.map((adventurer) => (
            <AdventurerCard key={adventurer.id} adventurer={adventurer}>
              <div className="card-controls">
                <BuyPoint adventurer={adventurer} game={game} />
                <SpendPoints adventurer={adventurer} game={game} />
                <DeityPicker adventurer={adventurer} game={game} />
                <SpellShop adventurer={adventurer} game={game} />
                <Respec adventurer={adventurer} game={game} />
              </div>
            </AdventurerCard>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Props every part of a temple card takes. */
interface CardPartProps {
  adventurer: Adventurer
  game: Game
}

/** Pay for one more attribute point. The price goes up each time. */
function BuyPoint({ adventurer, game }: CardPartProps) {
  const price = attributePointPrice(adventurer)
  const buy = () => game.send({ type: 'buyAttributePoint', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <span className="shop-detail">
        Attribute point: <strong>{formatCoins(price)}</strong>
      </span>
      <button type="button" className="small-button" onClick={buy} disabled={game.state.copper < price}>
        Buy
      </button>
    </div>
  )
}

/** One "+" button per stat, shown only while there are attribute points to spend. */
function SpendPoints({ adventurer, game }: CardPartProps) {
  if (adventurer.attributePoints === 0) return null
  const spend = (stat: string) =>
    game.send({ type: 'spendAttributePoint', adventurer: adventurer.id, stat, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      {STAT_NAMES.map((stat) => (
        <button
          key={stat}
          type="button"
          className="small-button"
          onClick={() => spend(stat)}
          title={`Raise ${STAT_INFO[stat].label} by 1`}
        >
          +{STAT_INFO[stat].short}
        </button>
      ))}
    </div>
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

/** A row per spell and miracle: what it needs, its price, and a Learn button (or "Known"). */
function SpellShop({ adventurer, game }: CardPartProps) {
  return (
    <>
      {SPELL_IDS.map((spell) => (
        <SpellRow key={spell} spell={spell} adventurer={adventurer} game={game} />
      ))}
    </>
  )
}

function SpellRow({ spell, adventurer, game }: CardPartProps & { spell: SpellId }) {
  const info = SPELLS[spell]
  const known = adventurer.spells.includes(spell)
  const price = spellPrice(game.state, spell)
  const learn = () => game.send({ type: 'learnSpell', adventurer: adventurer.id, spell, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <span className="shop-detail">
        {info.name} ({info.school}): learn with {describeStatNeeds(info.learnNeeds)}
        {info.castAgility > 0 && `, cast with Agility ${info.castAgility}`}
        {!known && (
          <>
            {' '}
            · <strong>{formatCoins(price)}</strong>
          </>
        )}
      </span>
      {known ? (
        <span className="shop-detail">Known</span>
      ) : (
        <button
          type="button"
          className="small-button"
          onClick={learn}
          disabled={!canLearn(adventurer, spell) || game.state.copper < price}
        >
          Learn
        </button>
      )}
    </div>
  )
}

/** "Intelligence 3", or "Faith 3". */
function describeStatNeeds(needs: Partial<Record<StatName, number>>): string {
  const list = Object.entries(needs) as [StatName, number][]
  return list.map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`).join(', ')
}

/** Put stats back to how they started and get the added points back to spend again. */
function Respec({ adventurer, game }: CardPartProps) {
  const price = respecPrice(adventurer)
  const added = pointsAdded(adventurer)
  const respec = () => game.send({ type: 'respec', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <span className="shop-detail">
        Respec ({added} points back): <strong>{formatCoins(price)}</strong>
      </span>
      <button
        type="button"
        className="small-button"
        onClick={respec}
        disabled={added === 0 || game.state.copper < price}
      >
        Respec
      </button>
    </div>
  )
}
