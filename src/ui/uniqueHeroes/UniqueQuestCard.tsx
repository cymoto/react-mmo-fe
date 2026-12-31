/**
 * A unique hero's next quest on the Quest board (see uniqueHeroes/quests/questBook.ts): whose it
 * is, what it's about, which of their quests it is, the reward (and that the hero joins after the
 * last one), and Start. It's on the board from the start and stays until the hero has joined, so
 * a failed try can simply be started again. The hero goes on top of the party you pick.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { formatMoney } from '../../economy/money'
import { progressOf } from '../../uniqueHeroes/uniqueHeroes'
import { questChainIds } from '../../uniqueHeroes/quests/questBook'
import type { UniqueQuest } from '../../uniqueHeroes/quests/questTypes'
import { capitalize } from '../shared/text/capitalize'
import type { Game } from '../useGame'

export const UniqueQuestCard = ({ story, party, game }: { story: UniqueQuest; party: string[]; game: Game }) => {
  const hero = UNIQUE_HEROES[story.heroId]
  // The hero's chain is their quests in step order (see questBook.ts).
  const chain = questChainIds(story.heroId)
  const number = progressOf(game.state, story.heroId).questsDone + 1
  const isLast = number >= chain.length
  const start = () => game.send({ type: 'startUniqueQuest', quest: story.id, party, player: LOCAL_PLAYER })
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md).
    <li className="shop-card unique-quest-card" data-testid="quest-offer-unique">
      <div>
        <h3>
          {hero.name}: {capitalize(story.name)} <span className="unique-tag">Unique hero</span>
        </h3>
        <p className="shop-detail">{story.blurb}</p>
        <p className="shop-detail">
          {hero.name}’s quest {number} of {chain.length} · {hero.name} goes with your party, and you control {hero.name} in its battles · CR {story.challengeRating}
        </p>
        <p className="shop-detail">
          Reward: <strong>{formatMoney(story.reward.copper)}</strong> and <strong>{story.reward.experience} experience</strong> each, maybe an item
          {isLast && (
            <>
              , and <strong>{hero.name} joins you for free</strong> (no roster slot needed)
            </>
          )}
        </p>
      </div>
      <button type="button" className="buy-button" data-testid="quest-start-unique" onClick={start}>
        Start
      </button>
    </li>
  )
}
