/**
 * The unique heroes' kits for the tests, read from the config (src/config/uniqueHeroes.ts).
 *
 * Every part of a kit is optional in the config (Noelani has pistols and Dash, Vairess has fists
 * and talents), so TypeScript can't know Noelani's pistols are there. These look each one up once
 * and stop the test run with a clear message if the config ever drops it, so the tests can use
 * them without checking every time.
 */
import { UNIQUE_HEROES, type DashSkill, type FaeFists, type SpikedClub, type TwinPistols } from '../../config/uniqueHeroes'

/** The value, or a clear error naming what the config is missing. */
const present = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`The unique heroes config has no ${what}`)
  return value
}

/** Noelani's twin pistols. */
export const NOELANI_PISTOLS: TwinPistols = present(UNIQUE_HEROES.noelani.pistols, 'pistols for Noelani')
/** Noelani's Dash. */
export const NOELANI_DASH: DashSkill = present(UNIQUE_HEROES.noelani.dash, 'Dash for Noelani')
/** Vairess's fists (her Fae gauntlets). */
export const VAIRESS_FISTS: FaeFists = present(UNIQUE_HEROES.vairess.fists, 'fists for Vairess')
/** Penelope's spiked club. */
export const PENELOPE_CLUB: SpikedClub = present(UNIQUE_HEROES.penelope.club, 'a spiked club for Penelope')
