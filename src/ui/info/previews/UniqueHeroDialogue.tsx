/**
 * The Unique heroes preview's last part: a playable dialogue preview. Pick any quest of the hero's
 * chain (every file in uniqueHeroes/quests/data/) and any scene of it, and it plays in the real
 * dialogue box. Picking a choice follows the story to the next scene; a battle or an event shows
 * as a one-line card with Continue (a battle goes on as if it was won). Restart goes back to the
 * picked scene. It follows the quest's data with the plain rules in uniqueHeroPreview.ts, and its
 * speakers read a throwaway sample game, so nothing here touches the real game.
 */
import { useMemo, useState } from 'react'
import { UNIQUE_HEROES, type UniqueHeroId } from '../../../config/uniqueHeroes'
import type { GameState } from '../../../core/gameState'
import { choiceLabel } from '../../../uniqueHeroes/quests/choiceChecks'
import type { Scene, SceneChoice, SceneId, UniqueQuest } from '../../../uniqueHeroes/quests/questTypes'
import { DialogueBox } from '../../uniqueHeroes/DialogueBox'
import {
  goOnInPreview,
  previewSampleState,
  previewScene,
  previewSceneIds,
  questPickerLabel,
  questsOfHero,
  sceneCardLine,
  startPreview,
  type DialoguePreviewStep,
} from './uniqueHeroPreview'

/** Pick a quest and a scene, then play through it in the real dialogue box. */
export const UniqueHeroDialogue = ({ heroId }: { heroId: UniqueHeroId }) => {
  const quests = questsOfHero(heroId)
  // useMemo builds the throwaway game once per hero, so the speakers' portraits don't flicker.
  const sampleState = useMemo(() => previewSampleState(heroId), [heroId])
  const [questIndex, setQuestIndex] = useState(0)
  const story = quests[questIndex]
  const [startId, setStartId] = useState<SceneId>(story?.start ?? '')
  const [step, setStep] = useState<DialoguePreviewStep>(() => (story ? startPreview(story) : { sceneId: null, notes: [] }))
  // Counts restarts, so the dialogue box starts again at its first line even on the same scene.
  const [run, setRun] = useState(0)
  if (!story) return <p className="shop-detail">{UNIQUE_HEROES[heroId].name} has no quests yet.</p>

  /** Plays from this scene of this quest, from its first line. */
  const playFrom = (quest: UniqueQuest, sceneId: SceneId) => {
    setStartId(sceneId)
    setStep(startPreview(quest, sceneId))
    setRun(run + 1)
  }
  const pickQuest = (index: number) => {
    setQuestIndex(index)
    playFrom(quests[index], quests[index].start)
  }
  const goOn = (choice?: number, checkFails?: boolean) => setStep(goOnInPreview(story, step, choice, checkFails))
  return (
    <div className="shop-card anim-card unique-preview-dialogue">
      <h4>Dialogue preview</h4>
      <p className="shop-detail">Speaks as a sample character of your own. Nothing here changes your game.</p>
      <div className="button-row">
        <select aria-label="Quest" value={questIndex} onChange={(event) => pickQuest(Number(event.target.value))}>
          {quests.map((quest, index) => (
            <option key={quest.id} value={index}>
              {questPickerLabel(quest)}
            </option>
          ))}
        </select>
        <select aria-label="Scene" value={startId} onChange={(event) => playFrom(story, event.target.value)}>
          {previewSceneIds(story).map((id) => (
            <option key={id} value={id}>
              {id} ({story.scenes[id].kind})
            </option>
          ))}
        </select>
        <button type="button" className="small-button" onClick={() => playFrom(story, startId)}>
          Restart
        </button>
      </div>
      <PreviewNotes lines={step.notes} />
      <PreviewScene key={`${run}-${step.sceneId}`} story={story} scene={previewScene(story, step)} sampleState={sampleState} onGoOn={goOn} />
    </div>
  )
}

/** What the last choice did (its lines and its HP and reward changes), as the quest shows them. */
const PreviewNotes = ({ lines }: { lines: string[] }) => {
  if (lines.length === 0) return null
  return (
    <div className="story-outcome">
      {lines.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
    </div>
  )
}

/** The scene showing: the real dialogue box, a one-line battle or event card, or the quest's end. */
const PreviewScene = ({
  story,
  scene,
  sampleState,
  onGoOn,
}: {
  story: UniqueQuest
  scene: Scene | undefined
  sampleState: GameState
  onGoOn: (choice?: number, checkFails?: boolean) => void
}) => {
  if (!scene) return <p className="story-outcome">The quest is won here, and {UNIQUE_HEROES[story.heroId].name} joins you. Restart to play it again.</p>
  if (scene.kind === 'dialogue') return <DialogueBox story={story} scene={scene} state={sampleState} onDone={onGoOn} />
  const choices = scene.kind === 'event' ? (scene.choices ?? []) : []
  return (
    <article className="story-card">
      <p>
        <strong>{sceneCardLine(scene)}</strong>
        {scene.kind === 'battle' && ' (Continue goes on as if it was won)'}
      </p>
      {choices.length > 0 ? (
        <PreviewChoices choices={choices} onGoOn={onGoOn} />
      ) : (
        <button type="button" className="buy-button" onClick={() => onGoOn()}>
          Continue
        </button>
      )}
    </article>
  )
}

/** An event scene's choices as buttons. A choice with a stat check gets two buttons, so both ways can be previewed (nothing is rolled). */
const PreviewChoices = ({ choices, onGoOn }: { choices: SceneChoice[]; onGoOn: (choice?: number, checkFails?: boolean) => void }) => {
  return (
    <div className="button-column story-choices">
      {choices.map((choice, index) =>
        choice.check ? (
          <div key={index} className="button-row">
            <button type="button" className="small-button story-choice" onClick={() => onGoOn(index)}>
              {choiceLabel(choice, null, [])}: passes
            </button>
            <button type="button" className="small-button story-choice" onClick={() => onGoOn(index, true)}>
              fails
            </button>
          </div>
        ) : (
          <button key={index} type="button" className="small-button story-choice" onClick={() => onGoOn(index)}>
            {choice.label}
          </button>
        ),
      )}
    </div>
  )
}
