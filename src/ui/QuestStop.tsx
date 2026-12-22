import { LOCAL_PLAYER } from '../core/actions'
import { findAdventurer } from '../heroes/adventurers'
import { choiceOddsAt, type ActiveQuest } from '../quests/questRun'
import { describeOdds, type ChoiceOdds } from '../quests/story/odds'
import { nextFightSummary } from '../quests/story/consequences/nextFightSummary'
import { maxHp, STAT_INFO, STAT_NAMES, type Stats } from '../heroes/stats'
import { eventArt } from './art'
import { BattleView } from './battle/BattleView'
import { capitalize } from './capitalize'
import { HeroPortrait } from './HeroPortrait'
import type { Game } from './useGame'

/**
 * One stop of the quest under way. At an event: the party, the event's text,
 * and either its choices or, once you've picked, what happened and Continue.
 * At the battle stop: the grid battle, then how it went and Continue.
 */
export function QuestStop({ quest, game }: { quest: ActiveQuest; game: Game }) {
  return (
    <>
      <p className="shop-detail">
        Stop <strong>{quest.stopsDone + 1}</strong> of <strong>{quest.stops}</strong> · Villain:{' '}
        <strong>{quest.villain}</strong>
      </p>
      {quest.battle ? <BattleStop quest={quest} game={game} /> : <EventStop quest={quest} game={game} />}
    </>
  )
}

/** The grid battle against the villain. Once it's over, what happened and Continue show under it. */
function BattleStop({ quest, game }: { quest: ActiveQuest; game: Game }) {
  return (
    <article className="story-card">
      <h3>Battle: {capitalize(quest.villain)}</h3>
      <BattleView game={game} quest={quest} battle={quest.battle!} />
      {quest.outcome !== null && <Outcome quest={quest} game={game} />}
    </article>
  )
}

function EventStop({ quest, game }: { quest: ActiveQuest; game: Game }) {
  return (
    <>
      <PartyStatus quest={quest} game={game} />
      <NextBattle quest={quest} game={game} />
      <article className="story-card">
        {/* The event's pixel picture from Quest; events saved before pictures have none. */}
        {quest.event.image && <img className="story-scene" src={eventArt(quest.event.image)} alt="" />}
        <h3>{quest.event.title}</h3>
        <p>{quest.event.text}</p>
        {/* What the party notices. Events saved before these lines have none. */}
        {quest.event.setup && <p className="story-setup">{quest.event.setup}</p>}
        {quest.outcome === null ? <Choices quest={quest} game={game} /> : <Outcome quest={quest} game={game} />}
      </article>
    </>
  )
}

/** A button for each choice. Picking one runs it. */
function Choices({ quest, game }: { quest: ActiveQuest; game: Game }) {
  const pick = (choice: number) => game.send({ type: 'pickChoice', quest: quest.id, choice, player: LOCAL_PLAYER })
  return (
    <div className="button-column story-choices">
      {quest.event.choices.map((choice, index) => (
        <button key={index} type="button" className="small-button story-choice" onClick={() => pick(index)}>
          {choice.label}
          <ChoiceOddsNote odds={choiceOddsAt(game.state, index)} />
        </button>
      ))}
    </div>
  )
}

/** "(Bill, 5 STR, 50% success chance)" after a choice whose result hangs on a check or a stat. */
function ChoiceOddsNote({ odds }: { odds: ChoiceOdds | null }) {
  if (!odds) return null
  return <span className="story-odds"> ({describeOdds(odds)})</span>
}

/** What happened after the choice, then Continue (or Head home after the last stop). */
function Outcome({ quest, game }: { quest: ActiveQuest; game: Game }) {
  const goOn = () => game.send({ type: 'continueQuest', quest: quest.id, player: LOCAL_PLAYER })
  const isLastStop = quest.stopsDone + 1 >= quest.stops
  return (
    <>
      <div className="story-outcome">
        {(quest.outcome ?? []).map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </div>
      <button type="button" className="buy-button" onClick={goOn}>
        {isLastStop ? 'Head home' : 'Continue'}
      </button>
    </>
  )
}

/** Each party member's name, HP on this quest, and any stat changes events gave them. */
function PartyStatus({ quest, game }: { quest: ActiveQuest; game: Game }) {
  return (
    <ul className="income-list">
      {quest.party.map((id) => {
        const adventurer = findAdventurer(game.state.adventurers, id)
        if (!adventurer) return null
        return (
          <li key={id}>
            <span className="portrait-name">
              <HeroPortrait armor={adventurer.gear.armor} name={adventurer.name} />
              {adventurer.name}
            </span>
            <span>
              {bonusText(quest.statBonus[id] ?? {})} HP {quest.hp[id]} / {maxHp(adventurer.stats, adventurer.level)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * What the quest's choices so far changed about the battle at the end, like
 * "+2 Bone hound" or "Mira +1 STR" (see quests/story/consequences/nextFightSummary.ts).
 * Nothing shows until a choice changes something. Saves from before version 27 have
 * no buffs or enemy percents, but the save upgrade fills those in.
 */
function NextBattle({ quest, game }: { quest: ActiveQuest; game: Game }) {
  const lines = nextFightSummary(quest.nextFight, game.state.adventurers)
  if (lines.length === 0) return null
  return (
    <div className="story-next-fight">
      <strong>Next battle:</strong> {lines.join(' · ')}
    </div>
  )
}

/** Like "+2 STR, -1 FAI", or nothing when there are no changes. */
function bonusText(bonus: Partial<Stats>): string {
  return STAT_NAMES.filter((name) => bonus[name])
    .map((name) => `${bonus[name]! > 0 ? '+' : ''}${bonus[name]} ${STAT_INFO[name].short}`)
    .join(', ')
}
