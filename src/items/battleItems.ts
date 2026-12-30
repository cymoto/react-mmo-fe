/**
 * Using items in battle. Each item fills one of a unit's pools back up (see ItemPool in
 * src/config/items.ts), on the unit itself or someone right next to them (a range of 1):
 * - the potion heals 5 HP,
 * - holy water restores 5 Divinity (what miracles cost),
 * - the mana potion restores 5 MP (what spells cost).
 * None of them goes past the unit's most, and an item only goes on someone who has that
 * pool and is below its most: a hero with no faith has no Divinity, so holy water can't be
 * used on them.
 *
 * - On your turn it's the action menu's Item choice (useItem). Using an item doesn't end
 *   the unit's go (n): they can still attack, cast or wait, and even take their walk back
 *   and walk somewhere else. A used item is gone for good.
 * - On the enemy turn, an enemy carrying potions (a pirate rifleman on deck) uses one
 *   (enemyUsesPotion) on an ally in reach, or itself, down to AI_POTION_HP_SHARE of its HP,
 *   then goes on with its turn as usual.
 *
 * An item only goes on someone standing on the unit's own side, never on an enemy, a cart or a door. Pure: no dice are needed. What's left in each hero's bag after the fight
 * goes back to the hero (see afterBattle.ts).
 */
import { AI_POTION_HP_SHARE, ITEMS, type ItemPool } from '../config/items'
import { addLog, findUnit, replaceUnit, type Battle } from '../battle/battleState'
import { isStructure } from '../battle/board/structures'
import { distance } from '../battle/grid'
import { withHealing } from '../battle/hitPoints'
import { withChangesScene, type SceneResult } from '../battle/scenes/scenes'
import { readyAdventurer } from '../battle/turns/actingUnit'
import type { BattleUnit } from '../battle/units'
import { countOf, isItemId, ITEM_IDS, withOneLess, type ItemId } from './items'

/** The words on the fight card and in the log, like "uses a potion" or "uses holy water". */
export const itemUseWords = (item: ItemId): string => {
  return ITEMS[item].useWords
}

/** The greyed-out note in the Item menu when an item has nobody to go on, like "Nobody hurt in reach". */
export const noTargetReason = (item: ItemId): string => {
  const pool = ITEMS[item].restores
  return pool === 'hp' ? 'Nobody hurt in reach' : `Nobody low on ${POOL_LABELS[pool]} in reach`
}

// ---------------------------------------------------------------------------
// The three pools an item can fill: HP, MP and Divinity
// ---------------------------------------------------------------------------

/** How each pool is written in the log and in menus. */
const POOL_LABELS: Record<ItemPool, string> = { hp: 'HP', mp: 'MP', divinity: 'Divinity' }

/** How much of a pool the unit has now, and the most it can hold. */
const poolOf = (unit: BattleUnit, pool: ItemPool): { now: number; most: number } => {
  if (pool === 'mp') return { now: unit.mp, most: unit.maxMp }
  if (pool === 'divinity') return { now: unit.divinity, most: unit.maxDivinity }
  return { now: unit.hp, most: unit.maxHp }
}

/** True when the unit has the pool at all (a most above 0) and it isn't full, so the item would do something. */
const hasRoomIn = (unit: BattleUnit, pool: ItemPool): boolean => {
  const { now, most } = poolOf(unit, pool)
  return most > 0 && now < most
}

/** The unit with `amount` more of the pool, never past its most. */
const withRestored = (unit: BattleUnit, pool: ItemPool, amount: number): BattleUnit => {
  if (pool === 'hp') return withHealing(unit, amount)
  const { now, most } = poolOf(unit, pool)
  return { ...unit, [pool]: Math.min(most, now + amount) }
}

/**
 * Which item a fight scene's action used, read back from its words ("uses a potion" -> 'potion'),
 * or null when it wasn't an item (an attack, a spell). The fight card uses it to show the item's
 * picture over the head of the one using it (src/ui/battle/fightCard/itemOverHead.ts).
 */
export const itemUsedIn = (action: string): ItemId | null => {
  return ITEM_IDS.find((item) => itemUseWords(item) === action) ?? null
}

/** Who the unit could use the item on now: standing, on its side, below its most of the item's pool, within reach (itself included). None without the item. */
export const itemTargets = (battle: Battle, unit: BattleUnit, item: ItemId): BattleUnit[] => {
  if (countOf(unit.items, item) <= 0 || unit.hp <= 0) return []
  return battle.units.filter((other) => isItemTarget(unit, other, item))
}

/** True if `other` is a standing ally (not a cart or door), or the unit itself, within the item's range and with room in its pool. */
const isItemTarget = (unit: BattleUnit, other: BattleUnit, item: ItemId): boolean => {
  const inReach = distance(unit.tile, other.tile) <= ITEMS[item].range
  const standingAlly = other.side === unit.side && !isStructure(other) && other.hp > 0
  return standingAlly && inReach && hasRoomIn(other, ITEMS[item].restores)
}

/**
 * Your turn: the unit uses one of its items on the target. Refused (the same battle back) when
 * the item is made up, the unit can't act, or the target isn't one of its item targets.
 * It doesn't use up the unit's go (see the top of this file).
 */
export const useItem = (battle: Battle, unitId: string, item: unknown, targetId: string): Battle => {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!isItemId(item) || !unit || !target || !itemTargets(battle, unit, item).includes(target)) return battle
  return giveItem(battle, unit.id, item, target.id)
}

/**
 * The enemy turn: the enemy heals the most hurt ally in reach (or itself) with a potion, if one is
 * down to AI_POTION_HP_SHARE of its HP or less. Otherwise (or with no potion) the same battle comes back.
 * Either way its turn goes on as usual afterwards.
 */
export const enemyUsesPotion = (battle: Battle, unitId: string): Battle => {
  const unit = findUnit(battle, unitId)
  const target = unit && badlyHurtFirst(itemTargets(battle, unit, 'potion'))[0]
  if (!unit || !target) return battle
  return giveItem(battle, unit.id, 'potion', target.id)
}

/** The targets down to AI_POTION_HP_SHARE of their HP or less, the most hurt (by share of HP) first. */
const badlyHurtFirst = (targets: BattleUnit[]): BattleUnit[] => {
  const share = (unit: BattleUnit) => unit.hp / unit.maxHp
  return targets.filter((unit) => share(unit) <= AI_POTION_HP_SHARE).sort((a, b) => share(a) - share(b))
}

/** One item from the user to the target: the target's pool fills, the user has one fewer, with a log line and a fight scene. */
const giveItem = (battle: Battle, userId: string, item: ItemId, targetId: string): Battle => {
  const { restores: pool, amount } = ITEMS[item]
  const user = findUnit(battle, userId)!
  const lighter = replaceUnit(battle, { ...user, items: withOneLess(user.items ?? {}, item) })
  const target = findUnit(lighter, targetId)!
  const filled = withRestored(target, pool, amount)
  const gained = poolOf(filled, pool).now - poolOf(target, pool).now
  const logged = addLog(replaceUnit(lighter, filled), `${useLine(user, target, item)} (+${gained} ${POOL_LABELS[pool]}).`)
  return withChangesScene(battle, logged, userId, itemUseWords(item), poolResults(targetId, pool, gained), userId === targetId)
}

/**
 * The fight card's result for an MP or Divinity item, named outright (the scene only spots HP
 * changes by itself). None for a potion: its healing is spotted like any other.
 */
const poolResults = (targetId: string, pool: ItemPool, gained: number): SceneResult[] => {
  if (pool === 'hp') return []
  return [{ unitId: targetId, change: pool === 'mp' ? 'mpUp' : 'divinityUp', amount: gained }]
}

/** "Mira uses a potion on Bran", or "Mira uses a potion" when it's on themselves. */
const useLine = (user: BattleUnit, target: BattleUnit, item: ItemId): string => {
  const words = `${user.name} ${itemUseWords(item)}`
  return user.id === target.id ? words : `${words} on ${target.name}`
}
