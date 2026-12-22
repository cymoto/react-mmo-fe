/**
 * useGame: the one place where React meets the game rules.
 *
 * It keeps the game state, sends a "tick" action a few times a second so
 * income keeps coming in, and saves to the browser every 10 seconds and
 * when the tab is hidden or closed. When the player has signed in with
 * Google, it also saves online (see useCloudSave.ts). Screens read the state it returns and
 * call send() for things the player does, like buying a Mine.
 *
 * A "hook" is a React function whose name starts with "use". It can hold
 * state and run side effects (like timers) for the component that calls it.
 */
import { useEffect, useReducer, useRef } from 'react'
import { LOCAL_PLAYER, type Action } from '../core/actions'
import { applyAction } from '../core/applyAction'
import { createNewGame, type GameState } from '../core/gameState'
import { loadFromBrowser, saveToBrowser } from './browserSave'
import { useCloudSave, type CloudSave } from './useCloudSave'

/** How often to check the clock and pay income. Shorter than a second so the counter never looks late. */
const TICK_EVERY_MS = 250

/** How often to save to the browser. */
const SAVE_EVERY_MS = 10_000

/** Loads the saved game (or starts a new one) and tells the rules the game was opened. */
function startGame(): GameState {
  const now = Date.now()
  const saved = loadFromBrowser() ?? createNewGame(now)
  return applyAction(saved, { type: 'resume', now, player: LOCAL_PLAYER })
}

/** What useGame gives a screen: the current state, a way to send the player's actions, the online save, and starting over. */
export interface Game {
  state: GameState
  send: (action: Action) => void
  cloud: CloudSave
  /** Throws the whole game away and starts a brand new one (the Settings tab's Reset save). */
  startOver: () => void
}

/**
 * Swapping in a whole saved game (the online one) isn't a game rule, so it's a
 * message of its own here. Everything else goes to the rules.
 */
export type GameMessage = Action | { type: 'loadGame'; state: GameState }

function gameReducer(state: GameState, message: GameMessage): GameState {
  return message.type === 'loadGame' ? message.state : applyAction(state, message)
}

export function useGame(): Game {
  // useReducer keeps the state and runs gameReducer for every message we "dispatch".
  // startGame runs once, the first time, to build the starting state.
  const [state, dispatch] = useReducer(gameReducer, undefined, startGame)

  // The timers below need the newest state, so keep a reference that always points at it.
  const latestState = useRef(state)
  latestState.current = state

  useTickTimer(dispatch)
  useAutoSave(latestState)
  const cloud = useCloudSave(latestState, dispatch)

  /** A fresh game replaces this one, and is saved to the browser straight away so a reload can't bring the old one back. */
  const startOver = () => {
    const fresh = createNewGame(Date.now())
    dispatch({ type: 'loadGame', state: fresh })
    saveToBrowser(fresh)
  }

  return { state, send: dispatch, cloud, startOver }
}

/** Sends a tick action with the current time, over and over, while the page is open. */
function useTickTimer(dispatch: (action: Action) => void): void {
  useEffect(() => {
    const timer = setInterval(() => {
      dispatch({ type: 'tick', now: Date.now(), player: LOCAL_PLAYER })
    }, TICK_EVERY_MS)
    // React calls this cleanup when the component goes away, so the timer stops.
    return () => clearInterval(timer)
  }, [dispatch])
}

/** Saves every few seconds, and right away when the tab is hidden or closed. */
function useAutoSave(latestState: { current: GameState }): void {
  useEffect(() => {
    const save = () => saveToBrowser(latestState.current)
    const saveIfHidden = () => {
      if (document.visibilityState === 'hidden') save()
    }

    const timer = setInterval(save, SAVE_EVERY_MS)
    // "pagehide" fires when the tab closes; "visibilitychange" when it's hidden (phones often skip pagehide).
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', saveIfHidden)

    return () => {
      clearInterval(timer)
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', saveIfHidden)
    }
  }, [latestState])
}
