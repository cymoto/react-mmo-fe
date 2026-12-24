/**
 * Enemy classes: the fighting roles an enemy can have. Hired adventurers
 * have no classes, but enemies do, so each kind of enemy plays a clear part:
 *
 * - tank: very hard to hurt and slow, and it guards frail allies.
 * - assassin: quick and fragile, fights up close and hunts the weakest adventurer.
 * - archer: shoots from a few tiles away and keeps its distance.
 * - rifleman: shoots from further than an archer and hits harder, but it
 *   can't move and shoot in the same turn (see the AI in src/battle/ai).
 * - priest: weak in a fight, but heals hurt allies with the Heal miracle.
 * - mortarman: carries a mortar, with the same rules as the heroes' one: it
 *   lobs shells 5 to 10 steps over mountains, can't hit anyone closer, can't
 *   move and shoot in the same turn, and can't dodge while lugging it.
 *
 * Each class is a set of starting numbers for an enemy's stat block, and an
 * AI archetype (see aiArchetypes.ts) with any extra AI tags. An
 * enemy kind in enemies.ts picks a class, then changes what it needs to
 * (like more HP for a troll). All the numbers are first guesses.
 */
import { behaves } from './aiArchetypes'
import type { EnemyStats } from './enemies'

export const ENEMY_CLASS_IDS = ['tank', 'assassin', 'archer', 'rifleman', 'priest', 'mortarman'] as const

export type EnemyClass = (typeof ENEMY_CLASS_IDS)[number]

export const ENEMY_CLASSES: Record<EnemyClass, Partial<EnemyStats>> = {
  tank: { hp: 18, attack: 3, defense: 5, agility: 0, move: 2, ...behaves('guard') },
  assassin: { hp: 9, attack: 5, defense: 0, agility: 6, move: 5, range: 1, ...behaves('stalker') },
  archer: { hp: 9, attack: 3, defense: 0, agility: 3, range: 3, ...behaves('shooter', ['vulnerable']) },
  rifleman: { hp: 9, attack: 6, defense: 0, agility: 1, range: 5, cantMoveAndShoot: true, ...behaves('shooter', ['vulnerable']) },
  priest: {
    hp: 10,
    attack: 1,
    defense: 0,
    resistance: 2,
    miraclePower: 2,
    divinity: 9,
    spells: ['heal'],
    ...behaves('healer', ['vulnerable', 'coward']),
  },
  mortarman: {
    hp: 9,
    attack: 7,
    defense: 0,
    agility: 0,
    move: 2,
    range: 10,
    minRange: 2,
    arcs: true,
    noDodge: true,
    cantMoveAndShoot: true,
    ...behaves('shooter', ['vulnerable']),
  },
}
