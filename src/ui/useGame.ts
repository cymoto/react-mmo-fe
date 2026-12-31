/**
 * useGame: the one place where React meets the game rules.
 *
 * It keeps the game state, sends a "tick" action a few times a second so
 * income keeps coming in, and saves to the browser every 10 seconds and
 * when the tab is hidden or closed. When the player has signed in with
 * Google, it also saves online (see useCloudSave.ts). Screens read the state it returns and
 * call send() for things the player does, like buying a Mine.
 *
 * It also runs an admin's practice game (see saving/practiceGame.ts): a fresh game played in
 * place of the real one, which saves nothing, until Back to my game hands the real one back.
 *
 * A "hook" is a React function whose name starts with "use". It can hold
 * state and run side effects (like timers) for the component that calls it.
 */
import { useCallback, useEffect, useReducer, useRef } from 'react'
import { LOCAL_PLAYER, type Action } from '../core/actions'
import { applyAction } from '../core/applyAction'
import { createNewGame, type GameState } from '../core/gameState'
import { gameReducer, type GameMessage } from './gameMessage'
import { loadFromBrowser, saveToBrowser } from './saving/browserSave'
import { practiceGame } from './saving/practiceGame'
import { useCloudSave, type CloudSave } from './saving/useCloudSave'
import { smokeSeed } from './shared/smokeSeed'
import { useEveryAndOnLeave } from './saving/useEveryAndOnLeave'

/** How often to check the clock and pay income. Shorter than a second so the counter never looks late. */
const TICK_EVERY_MS = 250

/** How often to save to the browser. */
const SAVE_EVERY_MS = 10_000

/**
 * Loads the saved game (or starts a new one) and tells the rules the game was opened.
 * A new game's dice use the smoke tests' fixed seed when the address has one (dev server only, see smokeSeed.ts).
 */
const startGame = (): GameState => {
  const now = Date.now()
  const saved = loadFromBrowser() ?? createNewGame(now, smokeSeed() ?? now)
  return applyAction(saved, { type: 'resume', now, player: LOCAL_PLAYER })
}

/** The admin's practice game, as a screen sees it (see saving/practiceGame.ts). */
export interface Practice {
  /** True while the practice game is played instead of the real one. */
  on: boolean
  /** Puts the real game to one side and starts a brand new, never-saved game. */
  start: () => void
  /** Throws the practice game away and brings the real game back. */
  leave: () => void
}

/** What useGame gives a screen: the current state, a way to send the player's actions, the online save, starting over and the practice game. */
export interface Game {
  state: GameState
  send: (action: Action) => void
  cloud: CloudSave
  /** Throws the whole game away and starts a brand new one (the Settings tab's Reset save). */
  startOver: () => void
  practice: Practice
}

// Kept here too so the files that already import it from useGame keep working.
export type { GameMessage }

export const useGame = (): Game => {
  // useReducer keeps the state and runs gameReducer for every message we "dispatch".
  // startGame runs once, the first time, to build the starting state.
  const [state, dispatch] = useReducer(gameReducer, undefined, startGame)

  // The timers below need the newest state, so keep a reference that always points at it.
  const latestState = useRef(state)
  latestState.current = state

  useTickTimer(dispatch)
  // Saves to this browser every few seconds, and right away when the tab is hidden or closed.
  useEveryAndOnLeave(() => saveToBrowser(latestState.current), SAVE_EVERY_MS)
  const cloud = useCloudSave(latestState, useRealGameDispatch(dispatch))

  /** A fresh game replaces this one, and is saved to the browser straight away so a reload can't bring the old one back. */
  // (During a practice game it starts the practice game over, and the save is skipped as always then.)
  const startOver = () => {
    const fresh = createNewGame(Date.now())
    dispatch({ type: 'loadGame', state: fresh })
    saveToBrowser(fresh)
  }

  const practice = usePractice(latestState, dispatch)

  return { state, send: dispatch, cloud, startOver, practice }
}

/**
 * Starting and leaving the practice game. Each swaps the whole game with a loadGame message, which
 * also redraws the page, so `on` (read from the switch while drawing) is always up to date.
 */
const usePractice = (latestState: { current: GameState }, dispatch: (message: GameMessage) => void): Practice => {
  const start = () => {
    dispatch({ type: 'loadGame', state: practiceGame.start(latestState.current, Date.now()) })
  }
  const leave = () => {
    const realGame = practiceGame.leave(Date.now())
    if (realGame) dispatch({ type: 'loadGame', state: realGame })
  }
  return { on: practiceGame.on, start, leave }
}

/**
 * The online save's messages (an online game it loaded, gifts it picked up) are for the real game.
 * During a practice game they go to the waiting real game instead of the one on screen.
 * useCallback keeps it the same function from one redraw to the next, so the online save's
 * page-open check (an effect that lists it) doesn't run again on every redraw.
 */
const useRealGameDispatch = (dispatch: (message: GameMessage) => void): ((message: GameMessage) => void) => {
  return useCallback(
    (message: GameMessage) => {
      if (practiceGame.on) practiceGame.sendToRealGame(message)
      else dispatch(message)
    },
    [dispatch],
  )
}

/** Sends a tick action with the current time, over and over, while the page is open. */
const useTickTimer = (dispatch: (action: Action) => void): void => {
  useEffect(() => {
    const timer = setInterval(() => {
      dispatch({ type: 'tick', now: Date.now(), player: LOCAL_PLAYER })
    }, TICK_EVERY_MS)
    // React calls this cleanup when the component goes away, so the timer stops.
    return () => clearInterval(timer)
  }, [dispatch])
}
