import { LOCAL_PLAYER } from '../../core/actions'
import { findAdventurer } from '../../heroes/adventurers'
import { isPlayerHero } from '../../heroes/playerCharacter'
import { choiceOddsAt, type ActiveQuest } from '../../quests/questRun'
import { aidFailed } from '../../quests/aid/aidQuest'
import { describeOdds, type ChoiceOdds } from '../../quests/story/odds'
import { nextFightSummary } from '../../quests/story/consequences/nextFightSummary'
import { heroMaxHp } from '../../gear/gear'
import { eventArt } from '../art/art'
import { BattleView } from '../battle/BattleView'
import { questGiveUpWarning } from '../battle/giveUpWords'
import { capitalize } from '../shared/text/capitalize'
import { HeroPortrait } from '../shared/HeroPortrait'
import { PlayerHeroTag } from '../shared/PlayerHeroTag'
import { statBonusText } from './statBonusText'
import type { Game } from '../useGame'
import { AidSeaStop } from './AidSeaStop'
import { ExpeditionAbout } from '../expeditions/ExpeditionAbout'
import { expeditionOf } from '../expeditions/expeditionView'

/**
 * One stop of the quest under way. At an event: the party, the event's text,
 * and either its choices or, once you've picked, what happened and Continue.
 * At the battle stop: the grid battle, then how it went and Continue.
 * An aid quest says what it carries instead of a villain, and its battles are convoy
 * battles (on the grid) and sea fights (AidSeaStop.tsx). An expedition (see src/ui/expeditions/)
 * says what it's out for and its haul so far, and its fights can come at any stop.
 */
export const QuestStop = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  return (
    <>
      <p className="shop-detail">
        Stop <strong>{quest.stopsDone + 1}</strong> of <strong>{quest.stops}</strong> · <QuestAbout quest={quest} />
      </p>
      <StopShown quest={quest} game={game} />
    </>
  )
}

/** What this stop shows: the grid battle, an aid quest's sea fight, or a story event. */
const StopShown = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  if (quest.battle) return <BattleStop quest={quest} game={game} />
  if (quest.aid?.seaBattle) return <AidSeaStop quest={quest} game={game} outcome={quest.outcome !== null && <Outcome quest={quest} game={game} />} />
  return <EventStop quest={quest} game={game} />
}

/**
 * The villain, or for an aid quest what it still carries and for whom: "Carrying 120 food and 60 medicine to Valdor",
 * or for an expedition what it's out for and the haul so far.
 */
const QuestAbout = ({ quest }: { quest: ActiveQuest }) => {
  const expedition = expeditionOf(quest)
  if (expedition) return <ExpeditionAbout expedition={expedition} />
  if (!quest.aid) return <>Villain: <strong>{quest.villain}</strong></>
  const { carried, kingdom } = quest.aid
  return (
    <>
      Carrying <strong>{carried.food} food</strong> and <strong>{carried.medicine} medicine</strong> to <strong>{kingdom}</strong>
    </>
  )
}

/** The grid battle against the villain (or an aid quest's convoy battle, or an expedition's fight). Once it's over, what happened and Continue show under it. */
const BattleStop = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md), like the others in this file.
    <article className="story-card" data-testid="quest-battle">
      <h3>{battleTitle(quest)}</h3>
      <BattleView game={game} owner={{ kind: 'quest', id: quest.id }} battle={quest.battle!} giveUpWarning={questGiveUpWarning(quest)} />
      {quest.outcome !== null && <Outcome quest={quest} game={game} />}
    </article>
  )
}

/** The battle's heading: whom it's against, or what it's for. */
const battleTitle = (quest: ActiveQuest): string => {
  if (quest.aid) return 'Battle: guard the convoy'
  // An expedition's fight is with whatever was inside the site (a dragon, ghosts, bandits...), so there's no villain:
  // it names the foe instead, like "Battle: The fire drakes".
  const expedition = expeditionOf(quest)
  if (expedition) return expedition.foe ? `Battle: ${capitalize(expedition.foe)}` : 'Battle: what lies within'
  return `Battle: ${capitalize(quest.villain)}`
}

/** A story event: the party's state, what the next battle will be like, the event card, and its choices or outcome. */
const EventStop = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  return (
    <>
      <PartyStatus quest={quest} game={game} />
      <NextBattle quest={quest} game={game} />
      <article className="story-card">
        <EventText quest={quest} />
        {/* Until a choice is picked the outcome is null, so the choices show; after, what happened shows. */}
        {quest.outcome === null ? <Choices quest={quest} game={game} /> : <Outcome quest={quest} game={game} />}
      </article>
    </>
  )
}

/** The event's picture, title, story text and what the party notices. */
const EventText = ({ quest }: { quest: ActiveQuest }) => {
  const { event } = quest
  return (
    <>
      {/* The event's pixel picture from Quest; events saved before pictures have none. */}
      {event.image && <img className="story-scene" src={eventArt(event.image)} alt="" />}
      <h3>{event.title}</h3>
      <p>{event.text}</p>
      {/* What the party notices. Events saved before these lines have none. */}
      {event.setup && <p className="story-setup">{event.setup}</p>}
    </>
  )
}

/** A button for each choice. Picking one runs it. */
const Choices = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  const pick = (choice: number) => game.send({ type: 'pickChoice', quest: quest.id, choice, player: LOCAL_PLAYER })
  return (
    <div className="button-column story-choices">
      {quest.event.choices.map((choice, index) => (
        <button key={index} type="button" className="small-button story-choice" data-testid="quest-choice" onClick={() => pick(index)}>
          {choice.label}
          <ChoiceOddsNote odds={choiceOddsAt(game.state, index)} />
        </button>
      ))}
    </div>
  )
}

/** "(Bill, 5 STR, 50% success chance)" after a choice whose result hangs on a check or a stat. */
const ChoiceOddsNote = ({ odds }: { odds: ChoiceOdds | null }) => {
  if (!odds) return null
  return <span className="story-odds"> ({describeOdds(odds)})</span>
}

/** What happened after the choice (or a battle), then Continue (or Head home after the last stop, or once an aid quest has failed). */
const Outcome = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  const goOn = () => game.send({ type: 'continueQuest', quest: quest.id, player: LOCAL_PLAYER })
  const isLastStop = quest.stopsDone + 1 >= quest.stops || aidFailed(quest.aid)
  return (
    <>
      <div className="story-outcome">
        {(quest.outcome ?? []).map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </div>
      <button type="button" className="buy-button" data-testid="quest-continue" onClick={goOn}>
        {isLastStop ? 'Head home' : 'Continue'}
      </button>
    </>
  )
}

/** Each party member's name, HP on this quest, and any stat changes events gave them. (A unique hero's quest shows it too.) */
export const PartyStatus = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  return (
    <ul className="income-list">
      {quest.party.map((id) => (
        <PartyMemberRow key={id} id={id} quest={quest} game={game} />
      ))}
    </ul>
  )
}

/** One party member: portrait and name, then their stat changes and HP left on this quest. */
const PartyMemberRow = ({ id, quest, game }: { id: string; quest: ActiveQuest; game: Game }) => {
  const adventurer = findAdventurer(game.state.adventurers, id)
  // Someone dismissed mid-quest (an old save) has no adventurer left to show.
  if (!adventurer) return null
  return (
    <li>
      <span className="portrait-name">
        <HeroPortrait adventurer={adventurer} />
        {adventurer.name}
        {isPlayerHero(game.state, id) && <PlayerHeroTag />}
      </span>
      <span>
        {statBonusText(quest.statBonus[id] ?? {})} HP {quest.hp[id]} / {heroMaxHp(adventurer)}
      </span>
    </li>
  )
}

/**
 * What the quest's choices so far changed about the battle at the end, like
 * "+2 Bone hound" or "Mira +1 STR" (see quests/story/consequences/nextFightSummary.ts).
 * Nothing shows until a choice changes something. Saves from before version 27 have
 * no buffs or enemy percents, but the save upgrade fills those in.
 */
const NextBattle = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  const lines = nextFightSummary(quest.nextFight, game.state.adventurers)
  if (lines.length === 0) return null
  return (
    <div className="story-next-fight">
      <strong>Next battle:</strong> {lines.join(' · ')}
    </div>
  )
}
