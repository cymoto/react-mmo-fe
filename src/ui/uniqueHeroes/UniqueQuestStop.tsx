/**
 * A unique hero's quest under way (see src/uniqueHeroes/quests/): the scene it's at.
 * - A dialogue scene: the JRPG dialogue box (DialogueBox.tsx).
 * - An event scene: a story card with its picture, title and text, then its choices or Continue.
 * - A battle scene: the grid battle, then how it went and Continue (or Head home after a loss).
 * What the last choice did (the scene's notes, like "Everyone loses 3 HP.") shows first,
 * and the party's HP shows at every scene but the battle.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import type { ActiveQuest } from '../../quests/activeQuest'
import { choiceLabel } from '../../uniqueHeroes/quests/choiceChecks'
import { currentScene, storyOf } from '../../uniqueHeroes/quests/questScenes'
import type { EventScene } from '../../uniqueHeroes/quests/questTypes'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { eventArt } from '../art/art'
import { BattleView } from '../battle/BattleView'
import { questGiveUpWarning } from '../battle/giveUpWords'
import { capitalize } from '../shared/text/capitalize'
import { PartyStatus } from '../quests/QuestStop'
import type { Game } from '../useGame'
import { DialogueBox } from './DialogueBox'

export const UniqueQuestStop = ({ quest, game }: { quest: ActiveQuest; game: Game }) => {
  const story = storyOf(quest)
  const scene = currentScene(quest)
  // A save from a game version with other scenes could name one this version doesn't have.
  if (!story || !scene) return <p className="shop-detail">This quest’s story can’t be found.</p>
  const hero = UNIQUE_HEROES[story.heroId]
  return (
    <>
      <p className="shop-detail">
        <strong>{hero.name}</strong>’s quest · you control {hero.name} in its battles
      </p>
      <Notes lines={quest.unique!.notes} />
      {scene.kind === 'battle' ? (
        <UniqueBattle quest={quest} leadsOn={scene.next !== null} game={game} />
      ) : (
        <>
          <PartyStatus quest={quest} game={game} />
          {/* key: a new scene is a new box, so it starts again at its first line. */}
          {scene.kind === 'dialogue' ? <DialogueBox key={quest.unique!.scene} story={story} scene={scene} state={game.state} onDone={(choice) => advance(quest, game, choice)} /> : <EventCard quest={quest} scene={scene} game={game} />}
        </>
      )}
    </>
  )
}

/** What the last choice did, if anything. */
const Notes = ({ lines }: { lines: string[] }) => {
  if (lines.length === 0) return null
  return (
    <div className="story-outcome" data-testid="unique-notes">
      {lines.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
    </div>
  )
}

/** Goes on from the quest's dialogue or event scene: to where the picked choice leads, or (with no choice) to its next scene. */
const advance = (quest: ActiveQuest, game: Game, choice?: number) => {
  game.send({ type: 'advanceUniqueQuest', quest: quest.id, choice, player: LOCAL_PLAYER })
}

/** An event scene: its picture (if any), title and text, then a button for each choice, or Continue. */
const EventCard = ({ quest, scene, game }: { quest: ActiveQuest; scene: EventScene; game: Game }) => {
  const send = (choice?: number) => advance(quest, game, choice)
  const choices = scene.choices ?? []
  return (
    <article className="story-card" data-testid="unique-event">
      {scene.image && <img className="story-scene" src={eventArt(scene.image)} alt="" />}
      <h3>{scene.title}</h3>
      {scene.text.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
      {choices.length > 0 ? (
        <div className="button-column story-choices">
          {choices.map((choice, index) => (
            <button key={index} type="button" className="small-button story-choice" data-testid="unique-choice" onClick={() => send(index)}>
              {/* With a stat check, the button names it and its chance, like "Sneak in (Agility check, 70%)". */}
              {choiceLabel(choice, quest, game.state.adventurers)}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="buy-button" data-testid="unique-continue" onClick={() => send()}>
          Continue
        </button>
      )}
    </article>
  )
}

/**
 * A set battle, then (once it's over) how it went and a button: Continue after a win that leads on,
 * Head home after the last battle or a loss (a lost battle fails the quest; it can be tried again).
 */
const UniqueBattle = ({ quest, leadsOn, game }: { quest: ActiveQuest; leadsOn: boolean; game: Game }) => {
  const goOn = () => game.send({ type: 'continueQuest', quest: quest.id, player: LOCAL_PLAYER })
  const won = quest.battle?.result === 'won'
  return (
    <article className="story-card" data-testid="quest-battle">
      <h3>Battle: {capitalize(quest.villain)}</h3>
      {quest.battle && <BattleView game={game} owner={{ kind: 'quest', id: quest.id }} battle={quest.battle} giveUpWarning={questGiveUpWarning(quest)} />}
      {quest.outcome !== null && (
        <>
          <div className="story-outcome">
            {quest.outcome.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
          <button type="button" className="buy-button" data-testid="quest-continue" onClick={goOn}>
            {won && leadsOn ? 'Continue' : 'Head home'}
          </button>
        </>
      )}
    </article>
  )
}
