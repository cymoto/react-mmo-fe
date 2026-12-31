import { LOCAL_PLAYER } from '../../core/actions'
import type { Adventurer } from '../../heroes/adventurers'
import { formatMoney } from '../../economy/money'
import { isRosterFull, recruitPrice, rosterSlotsUsed, ROSTER_SLOTS } from '../../heroes/inn'
import { isPlayerHero } from '../../heroes/playerCharacter'
import { isUniqueHero } from '../../uniqueHeroes/uniqueHeroes'
import { isOnQuest } from '../../quests/questRun'
import { isAtSea } from '../../port/captains'
import { AdventurerCard } from '../shared/AdventurerCard'
import { secondsUntil } from '../shared/text/countdowns'
import { formatDuration } from '../shared/text/formatDuration'
import type { Game } from '../useGame'
import { WalletLine } from '../shared/money/WalletLine'
import { ScoutingMark } from '../expeditions/ScoutingMark'
import { scoutingMarkOf } from '../expeditions/scoutingView'

/** The inn: hire recruits from a list that changes every few minutes, and see your roster. */
export const InnScreen = ({ game }: { game: Game }) => {
  return (
    <section className="panel" aria-labelledby="inn-title">
      <h2 id="inn-title">Inn</h2>
      <WalletLine copper={game.state.copper} />
      <RecruitList game={game} />
      <Roster game={game} />
    </section>
  )
}

/** The recruits for hire right now, and when new ones arrive. */
const RecruitList = ({ game }: { game: Game }) => {
  const { state } = game
  // lastTickAt moves forward every second, so it works as "now" for the countdown.
  const secondsLeft = secondsUntil(state.recruitsRefreshAt, state.lastTickAt)

  return (
    <>
      <h3 className="section-title">Recruits</h3>
      <p className="shop-detail">New recruits in {formatDuration(secondsLeft)}</p>
      {state.recruits.length === 0 ? (
        <p className="shop-detail">Everyone here has been hired. More will come.</p>
      ) : (
        <ul className="adventurer-list">
          {state.recruits.map((recruit) => (
            <RecruitCard key={recruit.id} recruit={recruit} game={game} />
          ))}
        </ul>
      )}
    </>
  )
}

/** One recruit with their price and a Hire button. */
const RecruitCard = ({ recruit, game }: { recruit: Adventurer; game: Game }) => {
  const { state, send } = game
  const price = recruitPrice(recruit)
  const rosterFull = isRosterFull(state)
  const canHire = !rosterFull && state.copper >= price
  const hire = () => send({ type: 'hireRecruit', recruit: recruit.id, player: LOCAL_PLAYER })

  return (
    <AdventurerCard adventurer={recruit}>
      <span className="shop-detail">
        Price: <strong>{formatMoney(price)}</strong>
      </span>
      {/* Greyed out when you can't pay or the roster is full. The rules refuse those hires too. */}
      <button type="button" className="buy-button" onClick={hire} disabled={!canHire}>
        {rosterFull ? 'Roster full' : 'Hire'}
      </button>
    </AdventurerCard>
  )
}

/**
 * The adventurers you've hired, each with a Dismiss button to free their slot.
 * Your own character is listed too, but takes no slot and can't be dismissed.
 */
const Roster = ({ game }: { game: Game }) => {
  const { state } = game

  return (
    <>
      <h3 className="section-title">
        Your adventurers ({rosterSlotsUsed(state)} of {ROSTER_SLOTS}, plus you{uniqueHeroNames(state.adventurers)})
      </h3>
      {state.adventurers.length === 0 ? (
        <p className="shop-detail">Nobody yet. Hire someone above.</p>
      ) : (
        <ul className="adventurer-list">
          {state.adventurers.map((adventurer) => (
            <AdventurerCard
              key={adventurer.id}
              adventurer={adventurer}
              showGearArt
              isYou={isPlayerHero(state, adventurer.id)}
              nameTag={<ScoutingMark state={state} heroId={adventurer.id} />}
            >
              <DismissButton adventurer={adventurer} game={game} />
            </AdventurerCard>
          ))}
        </ul>
      )}
    </>
  )
}

/**
 * Dismiss, to let an adventurer go. Nobody can be let go while they're away on a quest
 * or at sea captaining a ship, or out with a scouting party, and your own character and unique heroes never can (the rules refuse them all too).
 */
const DismissButton = ({ adventurer, game }: { adventurer: Adventurer; game: Game }) => {
  if (isOnQuest(game.state, adventurer.id)) return <span className="shop-detail">Away on a quest</span>
  if (scoutingMarkOf(game.state, adventurer.id) === 'Scouting') return <span className="shop-detail">Away with a scouting party</span>
  if (isAtSea(game.state, adventurer.id)) return <span className="shop-detail">At sea, captaining a ship</span>
  if (isPlayerHero(game.state, adventurer.id)) return <span className="shop-detail">Goes on every quest</span>
  // A unique hero (like Noelani, see src/uniqueHeroes/) stays for good and takes no roster slot.
  if (isUniqueHero(adventurer)) return <span className="shop-detail">Unique hero, stays with you</span>
  const dismiss = () => game.send({ type: 'dismissAdventurer', adventurer: adventurer.id, player: LOCAL_PLAYER })
  return (
    <button type="button" className="small-button" onClick={dismiss}>
      Dismiss
    </button>
  )
}

/** ", and Noelani" for the unique heroes on the roster (they take no slot either), or nothing. */
const uniqueHeroNames = (adventurers: readonly Adventurer[]): string => {
  const names = adventurers.filter(isUniqueHero).map((adventurer) => adventurer.name)
  return names.length > 0 ? ` and ${names.join(' and ')}` : ''
}
