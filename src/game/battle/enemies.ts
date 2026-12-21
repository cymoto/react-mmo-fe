/**
 * Enemy stat blocks: how strong each kind of enemy is in a grid battle.
 *
 * The enemy kinds and names come from Quest (n's Godot game); the numbers
 * are first guesses, easy to change. Quest's special moves (an archer
 * shooting along its row, a slime splitting) aren't in yet. How each enemy
 * moves and who it goes after comes from its AI tags (see src/game/ai/tags.ts).
 *
 * - attack: physical hit power (like Strength plus a weapon)
 * - spellPower: magic hit power, for enemies whose attacks are magic
 * - defense / resistance: cut physical / magic damage taken
 * - agility: dodge chance against physical hits
 * - move: tiles per turn; range: how far away it can hit (1 = next to it)
 * - tags: how its AI behaves, like ['guardian'] or ['vulnerable', 'skirmisher']
 */
import type { AiTag } from '../ai/tags'
import type { DamageKind } from './combat'

export interface EnemyStats {
  name: string
  hp: number
  attack: number
  spellPower: number
  defense: number
  resistance: number
  agility: number
  move: number
  range: number
  attackKind: DamageKind
  tags: AiTag[]
}

/** A small helper so each line below only lists what's different from a plain melee enemy. */
function enemy(name: string, stats: Partial<EnemyStats>): EnemyStats {
  return {
    name,
    hp: 10,
    attack: 3,
    spellPower: 0,
    defense: 1,
    resistance: 0,
    agility: 2,
    move: 3,
    range: 1,
    attackKind: 'physical',
    tags: ['brute'],
    ...stats,
  }
}

/** Every kind of enemy, by the id quest events use (like { "spawn": "bone_hound" }). */
export const ENEMIES: Record<string, EnemyStats> = {
  skeleton: enemy('Skeleton', { hp: 12 }),
  skeleton_archer: enemy('Skeleton archer', { hp: 9, defense: 0, agility: 3, range: 3, tags: ['skirmisher', 'vulnerable'] }),
  spearman: enemy('Shield spearman', { hp: 14, defense: 3, agility: 1, range: 2, tags: ['guardian'] }),
  armored_skeleton: enemy('Armored skeleton', { hp: 14, attack: 4, defense: 5, agility: 0, move: 2, tags: ['guardian'] }),
  bone_hound: enemy('Bone hound', { hp: 8, defense: 0, agility: 5, move: 5, tags: ['assassin', 'coward'] }),
  rock_troll: enemy('Rock troll', { hp: 16, attack: 4, defense: 2, agility: 0, move: 2, range: 3, tags: ['skirmisher'] }),
  club_troll: enemy('Club troll', { hp: 20, attack: 5, defense: 2, agility: 0, move: 2 }),
  ice_wizard: enemy('Ice wizard', { hp: 10, attack: 0, spellPower: 3, resistance: 2, range: 3, attackKind: 'magic', tags: ['vulnerable', 'skirmisher'] }),
  necromancer: enemy('Necromancer', { hp: 12, attack: 0, spellPower: 3, resistance: 3, move: 2, range: 3, attackKind: 'magic', tags: ['vulnerable', 'skirmisher', 'coward'] }),
  powder_keg: enemy('Powder keg skeleton', { hp: 6, attack: 7, defense: 0 }),
  wraith: enemy('Wraith', { hp: 10, defense: 0, resistance: 3, agility: 6, move: 4, tags: ['mage_hunter'] }),
  bog_slime: enemy('Bog slime', { hp: 18, defense: 2, agility: 0, move: 2, tags: ['sentry'] }),
  grave_worm: enemy('Grave worm', { hp: 12, attack: 4, move: 4, tags: ['sentry', 'assassin'] }),
}

/** True if the text is the id of a real enemy kind. Quest files are plain data, so the rules check. */
export function isEnemyKind(id: string): boolean {
  return id in ENEMIES
}

/**
 * The villain's own stat block for the battle at the end of a quest. HP is
 * added per party member later (see bossUnit in units.ts), so a bigger party
 * meets a tougher boss.
 */
export const BOSSES: Record<string, Partial<EnemyStats>> = {
  'the Bone Abbot': { attack: 4, defense: 2, resistance: 2 },
  'Lady Marrow': { attack: 0, spellPower: 4, resistance: 3, range: 3, attackKind: 'magic', tags: ['vulnerable', 'skirmisher'] },
  'the Grave Admiral': { attack: 4, defense: 2, range: 2 },
  'King Ossian the Hollow': { attack: 5, defense: 3, move: 2 },
  'the Rattling Bishop': { attack: 0, spellPower: 4, resistance: 2, range: 2, attackKind: 'magic', tags: ['vulnerable', 'mage_hunter'] },
  'Mother Ossuary': { attack: 4, defense: 1, agility: 3, move: 4, tags: ['assassin'] },
}

/** The boss's HP: this much, plus BOSS_HP_PER_ADVENTURER for each adventurer in the battle. */
export const BOSS_BASE_HP = 14
export const BOSS_HP_PER_ADVENTURER = 8

/**
 * Which minions fight beside each villain, by the villain's tags in pieces.json.
 * The battle takes kinds from the list in order, going round again if it needs more.
 */
export const MINIONS_BY_TAG: Record<string, string[]> = {
  troll: ['club_troll', 'rock_troll'],
  undead: ['skeleton', 'skeleton_archer', 'skeleton', 'bone_hound'],
}

/** Used when no tag of the villain has minions listed. */
export const DEFAULT_MINIONS = MINIONS_BY_TAG.undead
