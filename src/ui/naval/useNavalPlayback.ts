/**
 * useNavalPlayback: the events of the sea battle being played back on the board right now
 * (useNavalControls.ts uses it).
 *
 * After each order the rules hand back what happened as a list of events (a sail, a broadside,
 * a boarding). The board plays them one at a time: `playing` is that list with the one showing
 * first, and `next` drops it once it has finished. `playedFrom` is the battle just before those
 * events, so the board can draw each ship's losses only as the playback shows them
 * (see playback/lossesAsShown.ts).
 */
import { useEffect, useRef, useState } from 'react'
import type { NavalEvent } from '../../naval/events'
import type { NavalBattle } from '../../naval/navalBattle'

/** The battle just before a playback's events happened, and every one of those events. */
export interface PlayedFrom {
  before: NavalBattle
  events: NavalEvent[]
}

export interface NavalPlayback {
  /** The events still to play back, the first one showing. */
  playing: NavalEvent[]
  /** Where that playback started from (null before the first order). */
  playedFrom: PlayedFrom | null
  /** Starts playing back the events that took the battle on from `before`. */
  playBack: (before: NavalBattle, events: NavalEvent[]) => void
  /** The event showing has finished playing: go on to the next. */
  next: () => void
}

export const useNavalPlayback = (battle: NavalBattle): NavalPlayback => {
  // useState keeps a value between draws, and a new value draws the screen again.
  const [playing, setPlaying] = useState<NavalEvent[]>([])
  const [playedFrom, setPlayedFrom] = useState<PlayedFrom | null>(null)

  const playBack = (before: NavalBattle, events: NavalEvent[]) => {
    setPlayedFrom({ before, events })
    setPlaying(events)
  }

  usePlaybackWhenBoardingEnds(battle, playBack)

  return { playing, playedFrom, playBack, next: () => setPlaying(playing.slice(1)) }
}

/**
 * When a fight on deck ends (the battle had a boarding, and now it has none), plays back what
 * happened: the boarding's end, and the rest of the enemy turn if it was theirs. Those events
 * come from the deck's commands, not from an order sent here, so they're picked up this way.
 */
const usePlaybackWhenBoardingEnds = (battle: NavalBattle, playBack: (before: NavalBattle, events: NavalEvent[]) => void): void => {
  // useRef keeps a value between draws without causing a new draw: here, the battle last time
  // (so whether a boarding was on, and the ships as they were before the boarding's end).
  const last = useRef(battle)
  // A ref for playBack too, so the effect below only runs when the battle changes.
  const latestPlayBack = useRef(playBack)
  latestPlayBack.current = playBack
  // useEffect runs after React has drawn, each time the battle changes.
  useEffect(() => {
    if (last.current.boarding && !battle.boarding) latestPlayBack.current(last.current, battle.events)
    last.current = battle
  }, [battle])
}
