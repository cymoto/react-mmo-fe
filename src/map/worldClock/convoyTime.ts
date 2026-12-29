/**
 * Convoy time in one village, for the world clock (see worldClock.ts).
 * Every 30 minutes (CONVOY_EVERY_MS), in each village, in this order:
 *
 * 1. A village in no mood may get a festival or a sickness (see map/villageMoods.ts).
 * 2. Bandits may set up camp on its road (see map/raids/banditCamps.ts).
 * 3. Raiders may hit it, if it has something stored. Its troops at home may
 *    beat them off; if they don't, a defense fight waits for the player (see
 *    map/raids/fights.ts), and a village with no troops loses everything it had stored.
 * 4. It sends a convoy with everything above its stockpile, and its escort rides along.
 *
 * A village under attack (a defense fight still waiting) isn't raided again
 * and sends no convoys until the fight is done, but it still makes things.
 *
 * The order above is the order the seeded dice are rolled in, so it must not change.
 */
import { noTroops } from '../../config/troops'
import type { SeededDice } from '../../core/random'
import { rollBanditCamp } from '../raids/banditCamps'
import { withMap, withNewFight, type FightStart, type World } from './clockWorld'
import { newConvoy } from '../convoys/convoys'
import { defenseStrength, isUnderAttack } from '../raids/fights'
import { defenseChance, villageRaidChance } from '../raids/raids'
import { excessOver, isEmpty } from '../resources'
import { hasAnyTroops, takeUpTo } from '../garrison/troopCounts'
import { moodStartLine, rollVillageEvent, withMood } from '../villageMoods'
import { withNothingStored, type Village } from '../villages'
import { addMapLog, counted, findVillage, replaceVillage, type WorldMap } from '../worldMap'

/** Everything that happens in one village when convoys are due to leave (see the top of this file). */
export const convoyTimeIn = (world: World, villageId: string, time: number, dice: SeededDice): World => {
  // The order here is the order the dice are rolled in, so it must not change.
  const afterMood = maybeStartMood(world.map, villageId, time, dice)
  const afterCamp = maybeBanditsCamp(afterMood, villageId, dice)
  const afterRaid = maybeRaidVillage(withMap(world, afterCamp), villageId, time, dice)
  return sendConvoy(afterRaid, villageId, time)
}

/** The village with this id. Only called with ids taken from the map itself, so it's always there. */
const villageOn = (map: WorldMap, villageId: string): Village => {
  return findVillage(map, villageId)!
}

// --- 1. Festivals and sicknesses ---

/** A village in no mood may get a festival or a sickness, with a line of news. */
const maybeStartMood = (map: WorldMap, villageId: string, time: number, dice: SeededDice): WorldMap => {
  const village = villageOn(map, villageId)
  const kind = rollVillageEvent(village, dice)
  if (!kind) return map
  return addMapLog(replaceVillage(map, withMood(village, kind, time)), moodStartLine(village, kind))
}

// --- 2. Bandit camps ---

/** Bandits may set up camp on the village's road, with a line of news. */
const maybeBanditsCamp = (map: WorldMap, villageId: string, dice: SeededDice): WorldMap => {
  const village = villageOn(map, villageId)
  if (!rollBanditCamp(village, dice)) return map
  return addMapLog(replaceVillage(map, { ...village, banditCamp: true }), `Bandits set up camp on the road to ${village.name}.`)
}

// --- 3. Raids on the village ---

/**
 * Raiders may hit the village, and then its troops at home may beat them off.
 * A village already under attack rolls no dice here.
 * - Beaten off: nothing is lost.
 * - Not beaten off, with troops at home: a defense fight waits for the player.
 * - Not beaten off, with no troops: the raiders take everything it had stored.
 */
const maybeRaidVillage = (world: World, villageId: string, time: number, dice: SeededDice): World => {
  const village = villageOn(world.map, villageId)
  if (isUnderAttack(world.fights, villageId)) return world
  if (!raidersCome(village, dice)) return world
  if (troopsBeatThemOff(village, dice)) return withMap(world, raidBeaten(world.map, village))
  if (hasAnyTroops(village.troops)) return underAttack(world, village, time, dice)
  return withMap(world, storesTaken(world.map, village))
}

/**
 * True if raiders hit the village now. They only bother with a village that
 * has something to take, so an empty one rolls no dice; otherwise the dice are rolled once.
 */
const raidersCome = (village: Village, dice: SeededDice): boolean => {
  return !isEmpty(village.stored) && dice.next() < villageRaidChance(village)
}

/** True if the village's troops at home beat off the raid by themselves. Rolls the dice once (a village with no troops always loses that roll). */
const troopsBeatThemOff = (village: Village, dice: SeededDice): boolean => {
  return dice.next() < defenseChance(village)
}

/** The village beat off a raid, with a line of news (troops at home did it, if there were any). */
const raidBeaten = (map: WorldMap, village: Village): WorldMap => {
  const who = hasAnyTroops(village.troops) ? `${village.name}'s troops` : village.name
  return counted(addMapLog(map, `${who} beat off a raid.`), 'raidsBeaten')
}

/** Raiders took everything the village had stored, with a line of news. */
const storesTaken = (map: WorldMap, village: Village): WorldMap => {
  const emptied = replaceVillage(map, withNothingStored(village))
  return counted(addMapLog(emptied, `Raiders took everything ${village.name} had stored.`), 'raidsLost')
}

/** Raiders attack the village: its troops at home go to the walls, and a defense fight waits for the player. */
const underAttack = (world: World, village: Village, time: number, dice: SeededDice): World => {
  const manned = replaceVillage(world.map, { ...village, troops: noTroops() })
  const map = addMapLog(manned, `Raiders attack ${village.name}! Its troops hold the walls and wait for your orders.`)
  const start: FightStart = { kind: 'defense', village: village.id, convoy: null, strength: defenseStrength(village), troops: village.troops }
  return withNewFight(withMap(world, map), start, time, dice)
}

// --- 4. Sending the convoy ---

/**
 * Sends everything above the village's stockpile toward the kingdom, if
 * there's anything to send and the village isn't under attack. The escort
 * rides with it: as many of each troop as the escort asks for, or as many
 * as are at home if that's fewer. Rolls no dice.
 */
const sendConvoy = (world: World, villageId: string, time: number): World => {
  const map = world.map
  const village = villageOn(map, villageId)
  if (isUnderAttack(world.fights, villageId)) return world
  const { load, left } = excessOver(village.stored, village.stockpile)
  if (isEmpty(load)) return world
  const escort = takeUpTo(village.troops, village.escort)
  const convoy = newConvoy(`c${map.nextConvoyNumber}`, village, load, time, escort.taken)
  const villageAfter = { ...village, stored: left, troops: escort.left }
  return withMap(world, {
    ...replaceVillage(map, villageAfter),
    convoys: [...map.convoys, convoy],
    nextConvoyNumber: map.nextConvoyNumber + 1,
  })
}
