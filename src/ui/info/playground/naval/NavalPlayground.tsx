/**
 * The naval battleground: a practice sea battle, opened from the Info tab's
 * Battle playground (its Naval battle sub-tab). First a setup form (open sea or a raid on your port's
 * beach wall, how many ships a side, and the riflemen and crew on each), then
 * the battle itself.
 *
 * Like the land playground, the battle lives only in this screen's state
 * (useState), never in the saved game. The rules are in src/naval/.
 *
 * A boarding's fight on deck uses the real battle screen too. It's handed a copy of
 * the game whose `send` runs grid battle commands on this screen's battle instead of
 * the saved game (like the land playground, see info/playground/PlaygroundBattle.tsx).
 * The playground's ships sail with the default captain (see naval/playground.ts).
 */
import { useState } from 'react'
import type { Battle } from '../../../../battle/battleState'
import type { Action } from '../../../../core/actions'
import { battleCommandOf } from '../../../../core/battleCommands'
import { runBoardingCommand } from '../../../../naval/boarding/boardingBattle'
import { runNavalCommand, type NavalCommand } from '../../../../naval/commands'
import type { NavalBattle } from '../../../../naval/navalBattle'
import { createNavalBattle, defaultNavalSetup, type NavalSetup } from '../../../../naval/playground'
import { BattleView } from '../../../battle/BattleView'
import { PRACTICE_GIVE_UP } from '../../../battle/giveUpWords'
import { smokeSeed } from '../../../shared/smokeSeed'
import type { Game } from '../../../useGame'
import { NavalBattleView } from '../../../naval/NavalBattleView'
import { NavalSetupForm } from './NavalSetupForm'
import '../../../naval/naval.css'

/**
 * A fresh seed for the dice, so each Play is a different sea. (Screens may use Math.random; the rules never do.)
 * The smoke tests' fixed seed wins when the address has one (dev server only, see shared/smokeSeed.ts).
 */
const newSeed = (): number => {
  return smokeSeed() ?? Math.floor(Math.random() * 2 ** 31)
}

export const NavalPlayground = ({ game }: { game: Game }) => {
  const [setup, setSetup] = useState<NavalSetup>(defaultNavalSetup)
  const [battle, setBattle] = useState<NavalBattle | null>(null)
  // Bumped on every Play, so the battle screen starts fresh (React remakes a component whose key changes).
  const [round, setRound] = useState(0)

  const play = () => {
    setBattle(createNavalBattle(setup, newSeed()))
    setRound((count) => count + 1)
  }

  /** Runs an order on the battle, and hands back the new battle (the same one if nothing happened). */
  const send = (command: NavalCommand): NavalBattle | null => {
    if (!battle) return null
    const next = runNavalCommand(battle, command)
    setBattle(next)
    return next
  }

  /** Runs a command from the deck's battle screen on the fight on deck (anything that isn't a battle command is ignored). */
  const sendOnDeck = (action: Action) => {
    const command = battleCommandOf(action)
    // The update form (current => next) always works on the newest battle, even if two commands come quickly.
    if (command) setBattle((current) => current && runBoardingCommand(current, command))
  }
  const deckView = (deck: Battle) => <BattleView game={{ ...game, send: sendOnDeck }} owner={{ kind: 'boarding', id: 'playground' }} battle={deck} giveUpWarning={PRACTICE_GIVE_UP} />

  if (!battle) return <NavalSetupForm setup={setup} onChange={setSetup} onPlay={play} />
  return (
    <article className="story-card">
      <h3>{setup.scenario === 'raid' ? 'Port raid' : 'Naval battle'}</h3>
      <NavalBattleView key={round} battle={battle} send={send} deckView={deckView} giveUpWarning={PRACTICE_GIVE_UP} />
      <div className="button-row">
        <button type="button" className="buy-button" onClick={play}>
          Play again
        </button>
        <button type="button" className="buy-button" onClick={() => setBattle(null)}>
          Change setup
        </button>
      </div>
    </article>
  )
}
