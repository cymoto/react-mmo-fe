/**
 * Config numbers the rules divide by, or step time forward by.
 *
 * These are meant to be dialed up and down, but never to 0 (or below):
 * - a clock that steps forward by 0 ("the next offer is 0 ms after this one")
 *   would loop forever and freeze the browser tab;
 * - dividing by 0 gives NaN or Infinity, which then spoils every number it touches
 *   (a NaN in the wrong place once blanked the whole page).
 * So this test fails if one is set to 0 by mistake, before the game ever runs.
 */
import { describe, expect, it } from 'vitest'
import layout from '../../../public/art/sprites/layout.json'
import { INN_REFRESH_MS } from '../adventurers'
import { AMBUSH_COPPER_PER_STRENGTH, SECONDS_PER_DAY } from '../garrison'
import { RESOURCE_VALUES, TRADE_OFFER_EVERY_MS } from '../mail'
import { CONVOY_EVERY_MS, CONVOY_MIN_TRIP_SECONDS } from '../map'
import { PORT_RAIDS_PER_DAY, SEA_FIGHT_EVERY_HOURS, TRADE_TRIP_HOURS } from '../port'

/** Each number by the name it has in the config, so a failure says which one. */
const MUST_BE_ABOVE_ZERO: Record<string, number> = {
  // Clocks that step from one event to the next by this much.
  CONVOY_EVERY_MS,
  TRADE_OFFER_EVERY_MS,
  SEA_FIGHT_EVERY_HOURS,
  PORT_RAIDS_PER_DAY,
  INN_REFRESH_MS,
  // Lengths of time that are divided by (how far along a trip is).
  CONVOY_MIN_TRIP_SECONDS,
  TRADE_TRIP_HOURS,
  SECONDS_PER_DAY,
  // Values that are divided by.
  AMBUSH_COPPER_PER_STRENGTH,
  ...Object.fromEntries(Object.entries(RESOURCE_VALUES).map(([kind, value]) => [`RESOURCE_VALUES.${kind}`, value])),
  // Sprite sheets: the frame number is wrapped round by the frames in a row.
  'layout.json frame': layout.frame,
  'layout.json framesPerRow': layout.framesPerRow,
  // Effect sheets: screens pick an effect's frame from the time passed and its frame count.
  ...Object.fromEntries(layout.effects.flatMap((effect) => [[`effect ${effect.id} frames`, effect.frames], [`effect ${effect.id} size`, effect.size]])),
}

describe('config numbers that are divided by or stepped by', () => {
  for (const [name, value] of Object.entries(MUST_BE_ABOVE_ZERO)) {
    it(`${name} is a real number above 0`, () => {
      expect(Number.isFinite(value)).toBe(true)
      expect(value).toBeGreaterThan(0)
    })
  }
})
