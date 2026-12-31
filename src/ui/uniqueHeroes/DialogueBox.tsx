/**
 * The JRPG-style dialogue box for a unique hero's quest (n): the speaker's portrait stands on the
 * left or the right, with a text box under it holding their name and words. Click the box (or
 * press Enter or Space) for the next line. After the last line the scene's choices show as buttons
 * (number keys 1, 2, 3... pick them too), or, with no choices, one more click goes on.
 *
 * Which line is showing is only the screen's to know (React state), so it isn't saved; the rules
 * only hear about it when the scene is done: the box calls `onDone` (with the picked choice's
 * number, if any). In a quest that sends advanceUniqueQuest (see UniqueQuestStop.tsx); the Info
 * tab's Unique heroes preview follows the story on its own instead, so the real game isn't touched.
 * `state` is only read, for the speakers' names and portraits and to fill in {you}.
 */
import { useEffect, useState } from 'react'
import type { GameState } from '../../core/gameState'
import { choiceLabel } from '../../uniqueHeroes/quests/choiceChecks'
import type { DialogueScene, UniqueQuest } from '../../uniqueHeroes/quests/questTypes'
import { DialoguePortrait } from './DialoguePortrait'
import { fillYou, speakerOf } from './speakers'

export const DialogueBox = ({ story, scene, state, onDone }: { story: UniqueQuest; scene: DialogueScene; state: GameState; onDone: (choice?: number) => void }) => {
  // Which line is showing, counting from 0. useState keeps it between redraws. The screen gives
  // this box a new `key` for every scene, so a new scene starts again at its first line.
  const [lineIndex, setLineIndex] = useState(0)
  const choices = scene.choices ?? []
  const atLastLine = lineIndex >= scene.lines.length - 1
  const send = (choice?: number) => onDone(choice)
  // Next line; after the last one, on to the next scene (unless choices wait to be picked).
  const goOn = () => {
    if (!atLastLine) setLineIndex(lineIndex + 1)
    else if (choices.length === 0) send()
  }
  useDialogueKeys(goOn, atLastLine ? choices.length : 0, send)

  const line = scene.lines[Math.min(lineIndex, scene.lines.length - 1)]
  const speaker = speakerOf(line, story, state)
  return (
    <div className="dialogue" data-testid="unique-dialogue">
      <div className={`dialogue-stage dialogue-stage-${speaker.side}`}>{speaker.portrait && <DialoguePortrait portrait={speaker.portrait} name={speaker.name ?? ''} side={speaker.side} />}</div>
      {/* The text box is a button-like area: a click anywhere on it goes on. */}
      <div className="dialogue-box" role="button" tabIndex={0} aria-label="Next line" onClick={goOn}>
        {speaker.name && <p className="dialogue-name">{speaker.name}</p>}
        <p className={speaker.name ? 'dialogue-text' : 'dialogue-text dialogue-narration'}>{fillYou(line.text, state)}</p>
        {!(atLastLine && choices.length > 0) && <p className="dialogue-hint">▼ Click, or press Enter</p>}
      </div>
      {atLastLine && choices.length > 0 && <DialogueChoices labels={choices.map((choice) => choiceLabel(choice, state.activeQuest, state.adventurers))} onPick={send} />}
    </div>
  )
}

/** The scene's choices as buttons, numbered so the number keys can pick them. */
const DialogueChoices = ({ labels, onPick }: { labels: string[]; onPick: (choice: number) => void }) => {
  return (
    <div className="button-column story-choices dialogue-choices">
      {labels.map((label, index) => (
        <button key={index} type="button" className="small-button story-choice" data-testid="unique-choice" onClick={() => onPick(index)}>
          {index + 1}. {label}
        </button>
      ))}
    </div>
  )
}

/**
 * The keyboard for the dialogue box: Enter or Space for the next line, and while `choiceCount`
 * choices show, the number keys 1 to 9 pick one. A key pressed on a button (or a text box) is
 * left to it, so Space on a choice button doesn't also count as "next line".
 * useEffect adds the key listener to the whole page when the box shows, and takes it off again
 * (the function it returns) before the next redraw and when the box goes.
 */
const useDialogueKeys = (goOn: () => void, choiceCount: number, pick: (choice: number) => void) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement) return
      const number = Number(event.key)
      if (choiceCount > 0 && Number.isInteger(number) && number >= 1 && number <= choiceCount) {
        event.preventDefault()
        pick(number - 1)
      } else if (event.key === 'Enter' || event.key === ' ') {
        // preventDefault stops Space from scrolling the page.
        event.preventDefault()
        goOn()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goOn, choiceCount, pick])
}
