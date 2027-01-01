/**
 * Scouting party times in words, kept apart from the screens so they're easy to test:
 * how long a party will be away ("Back in about 30 minutes", on the card's button and in
 * the picker) and the live countdown beside a busy hero ("Scouting, back in 12:34").
 * The rules say when (src/quests/expeditions/scouting/scoutingBusy.ts); these only word it.
 */
import { clockCountdown } from '../shared/text/countdowns'
import { formatDuration } from '../shared/text/formatDuration'

/** Why a hero is busy with a scouting party and until when (ms on the game's clock), as the rules give it. */
export interface ScoutingBusy {
  kind: 'Scouting' | 'Worn out'
  until: number
}

/** How long a scouting party will be away, like "Back in about 30 minutes" (`tripMs` in milliseconds). */
export const tripTimeWords = (tripMs: number): string => {
  return `Back in about ${formatDuration(tripMs / 1000)}`
}

/**
 * The mark beside a busy hero, counting down from `now` (the game's clock, which moves on every
 * second): "Scouting, back in 12:34" while away, "Worn out, ready in 8:02" while resting after a
 * failed party, or null when they're free. Minutes and seconds only, never a clock time.
 */
export const busyMarkWords = (busy: ScoutingBusy | null, now: number): string | null => {
  if (!busy) return null
  const left = clockCountdown(busy.until - now)
  return busy.kind === 'Scouting' ? `Scouting, back in ${left}` : `Worn out, ready in ${left}`
}
