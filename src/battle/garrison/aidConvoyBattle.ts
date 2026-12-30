/**
 * An aid quest's convoy battle (n: "every battle is a convoy defense"): the same
 * ambush as a garrison convoy's (see fightSetups.ts), with the convoy's 7 carts in a
 * ring in the middle and raiders coming from every edge, but the quest's heroes guard
 * the carts instead of troops. There's no boss.
 *
 * The heroes stand on the free tiles nearest the carts, with the HP they have left on
 * the quest and what quest events gave them for this fight. The battle brings the
 * quest's own supplies, so arrows and gunpowder used here are used up. It's lost when
 * every cart is destroyed, every hero falls, or your own character falls.
 */
import { noTroops } from '../../config/troops'
import type { SeededDice } from '../../core/random'
import type { Supplies } from '../../map/resources'
import { unitAt, withResult, type Battle } from '../battleState'
import { isBlocked } from '../grid'
import { partyUnitsOn, type PartySetup } from '../setup/setup'
import { ambushStartTiles } from './ambushMap'
import { createAmbushBattle } from './fightSetups'

/** What an aid quest's convoy battle needs: the party (as for a quest battle), how strong the raiders are, and what the party carries. */
export interface AidConvoySetup extends PartySetup {
  /** How many raiders come (see fightLineup.ts). */
  strength: number
  /** How tough they are. */
  challengeRating: number
  /** The supplies the party carries on the quest. */
  supplies: Supplies
  dice: SeededDice
}

/** The convoy battle, ready for the party's first turn. The same setup always makes the same battle. */
export const createAidConvoyBattle = (setup: AidConvoySetup): Battle => {
  // The garrison's ambush with no troops at all: carts, raiders and the map, rolled with the quest's dice.
  const ambush = createAmbushBattle({ troops: noTroops(), garrisonLevel: 1, strength: setup.strength, challengeRating: setup.challengeRating, dice: setup.dice })
  const free = ambushStartTiles(ambush.map).filter((tile) => !isBlocked(ambush.map, tile) && !unitAt(ambush, tile))
  const heroes = partyUnitsOn(setup, free)
  // The party brings its own supplies. With no troops the ambush read as lost; with the heroes in, it's checked again.
  // (Its reserveTroops, none, stay: they only count in a garrison fight.)
  return withResult({ ...ambush, units: [...ambush.units, ...heroes], supplies: { ...setup.supplies }, result: 'fighting' })
}
