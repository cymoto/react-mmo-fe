/**
 * The naval battleground: a practice sea battle, opened from the Info tab's
 * Battle playground. First a setup form (how many ships a side, and the
 * riflemen and crew on each), then the battle itself.
 *
 * Like the land playground, the battle lives only in this screen's state
 * (useState), never in the saved game. The rules are in src/naval/.
 */
import { useState } from 'react'
// TEMPORARY: from the stub until the new move command lands (then from '../../naval/commands').
import { runNavalCommand, type NavalCommand } from './shipArrowStub'
import type { NavalBattle } from '../../naval/navalBattle'
import { createNavalBattle, defaultNavalSetup, type NavalSetup } from '../../naval/setup'
import { NavalBattleView } from './NavalBattleView'
import { NavalSetupForm } from './NavalSetupForm'
import './naval.css'

/** A fresh seed for the dice, so each Play is a different sea. (Screens may use Math.random; the rules never do.) */
function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 31)
}

export function NavalPlayground({ onBack }: { onBack: () => void }) {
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

  if (!battle) return <NavalSetupForm setup={setup} onChange={setSetup} onPlay={play} onBack={onBack} />
  return (
    <article className="story-card">
      <h3>Naval battle</h3>
      <NavalBattleView key={round} battle={battle} send={send} />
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
