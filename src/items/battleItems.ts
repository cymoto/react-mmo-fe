/**
 * Using items in battle. For now the only item is the potion (n): it heals
 * ITEMS.potion.heal HP (5) on the unit itself or someone right next to them (a range of 1).
 *
 * - On your turn it's the action menu's Item choice (useItem). Using an item doesn't end
 *   the unit's go (n): they can still attack, cast or wait, and even take their walk back
 *   and walk somewhere else. A used item is gone for good.
 * - On the enemy turn, an enemy carrying potions (a pirate rifleman on deck) uses one
 *   (enemyUsesPotion) on an ally in reach, or itself, down to AI_POTION_HP_SHARE of its HP,
 *   then goes on with its turn as usual.
 *
 * An item only goes on someone hurt and standing on the unit's own side, never on an enemy,
 * a cart or a door. Pure: no dice are needed. What's left in each hero's bag after the fight
 * goes back to the hero (see afterBattle.ts).
 */
import { AI_POTION_HP_SHARE, ITEMS } from '../config/items'
import { addLog, findUnit, replaceUnit, type Battle } from '../battle/battleState'
import { isStructure } from '../battle/board/structures'
import { distance } from '../battle/grid'
import { isHurtButStanding, withHealing } from '../battle/hitPoints'
import { withChangesScene } from '../battle/scenes/scenes'
import { readyAdventurer } from '../battle/turns/actingUnit'
import type { BattleUnit } from '../battle/units'
import { countOf, isItemId, ITEM_IDS, itemName, withOneLess, type ItemId } from './items'

/** The words on the fight card and in the log, like "uses a potion". */
export const itemUseWords = (item: ItemId): string => {
  return `uses a ${itemName(item).toLowerCase()}`
}

/**
 * Which item a fight scene's action used, read back from its words ("uses a potion" -> 'potion'),
 * or null when it wasn't an item (an attack, a spell). The fight card uses it to show the item's
 * picture over the head of the one using it (src/ui/battle/fightCard/itemOverHead.ts).
 */
export const itemUsedIn = (action: string): ItemId | null => {
  return ITEM_IDS.find((item) => itemUseWords(item) === action) ?? null
}

/** Who the unit could use the item on now: hurt and standing, on its side, within the item's reach (itself included). None without the item. */
export const itemTargets = (battle: Battle, unit: BattleUnit, item: ItemId): BattleUnit[] => {
  if (countOf(unit.items, item) <= 0 || unit.hp <= 0) return []
  return battle.units.filter((other) => isItemTarget(unit, other, item))
}

/** True if `other` is a hurt ally (not a cart or door), or the unit itself, within the item's range. */
const isItemTarget = (unit: BattleUnit, other: BattleUnit, item: ItemId): boolean => {
  const inReach = distance(unit.tile, other.tile) <= ITEMS[item].range
  return other.side === unit.side && !isStructure(other) && isHurtButStanding(other) && inReach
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

/** One item from the user to the target: the target heals, the user has one fewer, with a log line and a fight scene. */
const giveItem = (battle: Battle, userId: string, item: ItemId, targetId: string): Battle => {
  const user = findUnit(battle, userId)!
  const lighter = replaceUnit(battle, { ...user, items: withOneLess(user.items ?? {}, item) })
  const target = findUnit(lighter, targetId)!
  const healed = withHealing(target, ITEMS[item].heal)
  const after = replaceUnit(lighter, healed)
  const logged = addLog(after, `${useLine(user, target, item)} (+${healed.hp - target.hp} HP).`)
  return withChangesScene(battle, logged, userId, itemUseWords(item), [], userId === targetId)
}

/** "Mira uses a potion on Bran", or "Mira uses a potion" when it's on themselves. */
const useLine = (user: BattleUnit, target: BattleUnit, item: ItemId): string => {
  const words = `${user.name} ${itemUseWords(item)}`
  return user.id === target.id ? words : `${words} on ${target.name}`
}
