import { LOCAL_PLAYER } from '../game/actions'
import type { Adventurer } from '../game/adventurers'
import { formatCoins } from '../game/coins'
import { isRosterFull, recruitPrice, ROSTER_SLOTS } from '../game/inn'
import { isOnQuest } from '../game/questRun'
import { AdventurerCard } from './AdventurerCard'
import { CharismaNote } from './CharismaNote'
import { formatDuration } from './formatDuration'
import type { Game } from './useGame'

/** The inn: hire recruits from a list that changes every few minutes, and see your roster. */
export function InnScreen({ game }: { game: Game }) {
  return (
    <section className="panel" aria-labelledby="inn-title">
      <h2 id="inn-title">Inn</h2>
      <p className="income">
        You have <strong>{formatCoins(game.state.copper)}</strong>
        <CharismaNote state={game.state} />
      </p>
      <RecruitList game={game} />
      <Roster game={game} />
    </section>
  )
}

/** The recruits for hire right now, and when new ones arrive. */
function RecruitList({ game }: { game: Game }) {
  const { state } = game
  // lastTickAt moves forward every second, so it works as "now" for the countdown.
  const secondsLeft = Math.max(0, Math.ceil((state.recruitsRefreshAt - state.lastTickAt) / 1000))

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
function RecruitCard({ recruit, game }: { recruit: Adventurer; game: Game }) {
  const { state, send } = game
  const price = recruitPrice(state, recruit)
  const rosterFull = isRosterFull(state)
  const canHire = !rosterFull && state.copper >= price
  const hire = () => send({ type: 'hireRecruit', recruit: recruit.id, player: LOCAL_PLAYER })

  return (
    <AdventurerCard adventurer={recruit}>
      <span className="shop-detail">
        Price: <strong>{formatCoins(price)}</strong>
      </span>
      {/* Greyed out when you can't pay or the roster is full. The rules refuse those hires too. */}
      <button type="button" className="buy-button" onClick={hire} disabled={!canHire}>
        {rosterFull ? 'Roster full' : 'Hire'}
      </button>
    </AdventurerCard>
  )
}

/** The adventurers you've hired, each with a Dismiss button to free their slot. */
function Roster({ game }: { game: Game }) {
  const { state, send } = game
  const dismiss = (id: string) => send({ type: 'dismissAdventurer', adventurer: id, player: LOCAL_PLAYER })

  return (
    <>
      <h3 className="section-title">
        Your adventurers ({state.adventurers.length} of {ROSTER_SLOTS})
      </h3>
      {state.adventurers.length === 0 ? (
        <p className="shop-detail">Nobody yet. Hire someone above.</p>
      ) : (
        <ul className="adventurer-list">
          {state.adventurers.map((adventurer) => (
            <AdventurerCard key={adventurer.id} adventurer={adventurer}>
              {/* Nobody can be let go while they're away on a quest. The rules refuse it too. */}
              {isOnQuest(state, adventurer.id) ? (
                <span className="shop-detail">Away on a quest</span>
              ) : (
                <button type="button" className="small-button" onClick={() => dismiss(adventurer.id)}>
                  Dismiss
                </button>
              )}
            </AdventurerCard>
          ))}
        </ul>
      )}
    </>
  )
}
