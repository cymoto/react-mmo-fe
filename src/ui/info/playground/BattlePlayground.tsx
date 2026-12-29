/**
 * The Info tab's battle playground: try out any battle without risking
 * anything. Pick the map (ambushed convoy, village gate or a regular quest
 * battle), how many of each troop, which heroes (made up here or your own
 * hired ones), which enemies (and a boss on the regular map), the garrison
 * level and the enemies' challenge rating, then press Play.
 *
 * The battle runs on the same rules and battle screen as a real fight, but
 * it lives only in this screen's state (useState), never in the saved game:
 * each command the battle screen sends is run here, on the playground's own
 * battle (see battle/playground.ts and core/battleCommands.ts).
 */
import { useState } from 'react'
import { createPlaygroundBattle, heroesOf, type Playground, type PlaygroundSetup } from '../../../battle/setup/playground'
import { NavalPlayground } from '../../naval/playground/NavalPlayground'
import { smokeSeed } from '../../shared/smokeSeed'
import type { Game } from '../../useGame'
import { defaultPlaygroundSetup } from './playgroundSetup'
import { PlaygroundBattle } from './PlaygroundBattle'
import { SetupForm } from './SetupForm'

/**
 * A fresh seed for the dice, so each Play is a different battle. (Screens may use Math.random; the rules never do.)
 * The smoke tests' fixed seed wins when the address has one (dev server only, see shared/smokeSeed.ts).
 */
const newSeed = (): number => {
  return smokeSeed() ?? Math.floor(Math.random() * 2 ** 31)
}

export const BattlePlayground = ({ game }: { game: Game }) => {
  // What's picked in the form, and the battle once Play is pressed (null while setting up).
  const [setup, setSetup] = useState<PlaygroundSetup>(defaultPlaygroundSetup)
  const [playground, setPlayground] = useState<Playground | null>(null)
  // Bumped on every Play, so the battle screen starts fresh each time (React remakes a component whose key changes).
  const [round, setRound] = useState(0)
  // True while the naval battleground is open instead (its own setup and sea battle, see naval/playground/NavalPlayground.tsx).
  const [naval, setNaval] = useState(false)

  const play = () => {
    setPlayground(createPlaygroundBattle(setup, newSeed()))
    setRound((count) => count + 1)
  }

  if (naval) return <NavalPlayground game={game} onBack={() => setNaval(false)} />
  if (!playground)
    return (
      <>
        <div className="button-row">
          <button type="button" className="small-button" data-testid="playground-naval" onClick={() => setNaval(true)}>
            Naval battle
          </button>
        </div>
        <SetupForm setup={setup} hired={game.state.adventurers} onChange={setSetup} onPlay={play} />
      </>
    )
  return (
    <PlaygroundBattle
      key={round}
      game={game}
      heroes={heroesOf(setup)}
      playground={playground}
      onChange={setPlayground}
      onPlayAgain={play}
      onBack={() => setPlayground(null)}
    />
  )
}
