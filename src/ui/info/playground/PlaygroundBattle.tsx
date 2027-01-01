/**
 * The playground's battle (see BattlePlayground.tsx): the real battle screen,
 * running on a battle kept only in the playground's state, with Play again
 * and Change setup under it.
 */
import type { Playground } from '../../../battle/setup/playground'
import { runPlaygroundCommand } from '../../../battle/setup/playground'
import { battleCommandOf } from '../../../core/battleCommands'
import type { Action } from '../../../core/actions'
import type { Adventurer } from '../../../heroes/adventurers'
import { BattleView } from '../../battle/BattleView'
import { PRACTICE_GIVE_UP } from '../../battle/giveUpWords'
import type { Game } from '../../useGame'
import { playgroundResultLine } from './playgroundSetup'

interface PlaygroundBattleProps {
  game: Game
  /** The playground's heroes, so the battle screen can find their gear and info like any adventurer's. */
  heroes: readonly Adventurer[]
  playground: Playground
  onChange: (update: (playground: Playground | null) => Playground | null) => void
  onPlayAgain: () => void
  onBack: () => void
}

/**
 * The battle screen on the playground's battle. It's handed a copy of the game whose
 * `send` runs battle commands here instead of in the saved game (anything else is ignored),
 * and whose adventurer list has the playground's heroes in front, so the screen draws their
 * armor and shows their info popup. The copy is only for this screen: the save never sees it.
 */
export const PlaygroundBattle = ({ game, heroes, playground, onChange, onPlayAgain, onBack }: PlaygroundBattleProps) => {
  const send = (action: Action) => {
    const command = battleCommandOf(action)
    // The update form (current => next) always works on the newest battle, even if two commands come quickly.
    if (command) onChange((current) => current && runPlaygroundCommand(current, command))
  }
  const result = playgroundResultLine(playground.battle.result)
  const state = { ...game.state, adventurers: [...heroes, ...game.state.adventurers] }
  return (
    <article className="story-card">
      <h3>Practice battle</h3>
      <BattleView game={{ ...game, state, send }} owner={{ kind: 'fight', id: 'playground' }} battle={playground.battle} giveUpWarning={PRACTICE_GIVE_UP} />
      {result && (
        <div className="story-outcome" role="status">
          <p>
            <strong>{result}</strong>
          </p>
        </div>
      )}
      <div className="button-row">
        <button type="button" className="buy-button" onClick={onPlayAgain}>
          Play again
        </button>
        <button type="button" className="buy-button" data-testid="playground-change-setup" onClick={onBack}>
          Change setup
        </button>
      </div>
    </article>
  )
}
