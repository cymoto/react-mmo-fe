/**
 * The bosses: each quest's villain, met in the battle at its end, and the
 * minions each villain brings. The numbers are first guesses, easy to change.
 *
 * A boss's stat block lists only what's different from a plain melee enemy
 * (see EnemyStats in enemies.ts, which also lists what each field means).
 * enemies.ts passes everything here on, so it can be read from either file.
 */
import { behaves } from './aiArchetypes'
import { FLAME_BREATH_SIZE } from './dragon'
import type { EnemyStats } from './enemies'
import { MAX_LIVING_THRALLS, SUMMON_REACH, THRALL_KIND, THRALLS_PER_TURN } from './lich'

/**
 * The villain's own stat block for the battle at the end of a quest. HP is
 * added per party member later (see bossUnit in units.ts), so a bigger party
 * meets a tougher boss.
 */
export const BOSSES: Record<string, Partial<EnemyStats>> = {
  'the Bone Abbot': { attack: 4, defense: 2, resistance: 2, ...behaves('brawler') },
  'Lady Marrow': { attack: 0, spellPower: 4, resistance: 3, range: 3, attackKind: 'magic', ...behaves('shooter', ['vulnerable']) },
  'the Grave Admiral': { attack: 4, defense: 2, range: 2, ...behaves('brawler') },
  'King Ossian the Hollow': { attack: 5, defense: 3, move: 2, ...behaves('brawler') },
  'the Rattling Bishop': { attack: 0, spellPower: 4, resistance: 2, range: 2, attackKind: 'magic', ...behaves('mageHunter', ['vulnerable']) },
  'Mother Ossuary': { attack: 4, defense: 1, agility: 3, move: 4, ...behaves('stalker') },
  // Dr Warmachine (n asked for him): an armored steam train with a big turret cannon on top. A charger, so
  // it always rolls at the nearest hero. Its gun hits hard from far away (attack, range), and its 'warMachine'
  // ability makes it attack twice a turn, with a flamethrower instead when a hero is right next to it (the
  // flame's power is its spellPower; see src/battle/warMachine.ts). Heavy armor, but too big to dodge.
  // Every number is a first guess.
  'Dr Warmachine': { attack: 6, spellPower: 4, defense: 4, resistance: 1, agility: 0, move: 3, range: 6, ...behaves('charger'), ability: { kind: 'warMachine', shots: 2 } },
  // --- Naeruhn, the dragon boss ---
  // Two attacks: claws (its attack, a melee hit next to it) and the flame breath (its spell power, fire
  // over the 3 x 3 square next to it, see src/battle/flameBreath.ts). Its AI (the 'dragon' archetype) goes after the biggest group
  // of heroes (see src/battle/ai/targeting/biggestGroup.ts). All the numbers are first guesses.
  Naeruhn: { attack: 6, spellPower: 5, defense: 3, resistance: 3, agility: 1, move: 4, range: 1, ...behaves('dragon'), ability: { kind: 'flameBreath', size: FLAME_BREATH_SIZE } },
  // --- The Lich of Ehramast (n asked for it) ---
  // A robed skeletal sorcerer king. Each of its turns it raises thralls around it (its 'summon' ability, see
  // src/battle/summon.ts; how many and the cap are in src/config/lich.ts), then throws dark magic from range
  // (its spell power, against the hero's resistance). A shooter, so it keeps its distance behind its thralls,
  // and 'vulnerable', so guards shield it. Frail in the body but hard to hurt with magic. Every number is a first guess.
  'Lich of Ehramast': {
    attack: 0,
    spellPower: 5,
    defense: 2,
    resistance: 4,
    agility: 1,
    move: 3,
    range: 3,
    attackKind: 'magic',
    ...behaves('shooter', ['vulnerable']),
    ability: { kind: 'summon', summons: THRALL_KIND, perTurn: THRALLS_PER_TURN, maxLiving: MAX_LIVING_THRALLS, reach: SUMMON_REACH },
  },
}

/** The weapon picture beside every boss on the grid (see weaponArt in EnemyStats, enemies.ts). */
export const BOSS_WEAPON_ART = 'enemy-weapons/dark-blade'

/**
 * Villains drawn with a picture of their own instead of the shared boss (the
 * skeleton lord), by the unit kind the screens look the picture up by:
 * public/art/enemies/<kind>.svg and the sprite sheet enemies/<kind>.png. A
 * villain with its own picture has no weapon drawn beside it (its body shows it).
 * Villains not listed here are drawn as 'boss'.
 */
export const BOSS_PICTURES: Record<string, string> = {
  // Dr Warmachine: a small armored steam train with a big turret cannon on top.
  'Dr Warmachine': 'dr_warmachine',
  // Naeruhn, the dragon: drawn as a dragon.
  Naeruhn: 'dragon',
  // The Lich of Ehramast: a robed skeleton with a crown and a glowing phylactery.
  'Lich of Ehramast': 'lich',
}

/** The boss's HP: this much, plus BOSS_HP_PER_ADVENTURER for each adventurer in the battle. */
export const BOSS_BASE_HP = 14
export const BOSS_HP_PER_ADVENTURER = 8

/**
 * Which minions fight beside each villain, by the villain's tags in pieces.json.
 * The villain's last tag with a list wins (the tags go from general to
 * specific, like ["undead", "sea"]), so each villain brings their own mix of
 * enemy classes. The battle takes kinds from the list in order, going round
 * again if it needs more.
 */
export const MINIONS_BY_TAG: Record<string, string[]> = {
  troll: ['club_troll', 'rock_troll', 'troll_mortarman', 'mounted_troll'],
  undead: ['skeleton', 'skeleton_archer', 'skeleton', 'bone_hound', 'skeleton_mortarman', 'mounted_skeleton'],
  // The Bone Abbot: priests behind a wall of armor.
  holy: ['skeleton', 'bone_priest', 'armored_skeleton', 'skeleton_archer', 'undead_knight'],
  // Lady Marrow: shooters.
  magic: ['skeleton_archer', 'skeleton', 'skeleton_rifleman', 'bone_priest'],
  // The Grave Admiral: a crew with rifles.
  sea: ['skeleton', 'skeleton_rifleman', 'skeleton_mortarman', 'armored_skeleton', 'skeleton_rifleman'],
  // The Rattling Bishop: tanks (undead knights too) and a healer.
  cursed: ['armored_skeleton', 'skeleton_archer', 'bone_priest', 'skeleton', 'undead_knight'],
  // Dr Warmachine: only automatons. Sword automatons up front, with every kind of shooter behind them.
  machines: ['automaton', 'automaton_archer', 'automaton', 'automaton_rifleman', 'automaton_mortarman', 'automaton_archer'],
  // Mother Ossuary: fast hunters, riders among them (a chaos siren too), and a giant spider whose bite poisons.
  graves: ['bone_hound', 'skeleton', 'giant_spider', 'bone_hound', 'bone_priest', 'mounted_undead_knight', 'mounted_skeleton', 'chaos_siren'],
  // Naeruhn, the dragon: drakes and golems, with some skeletons.
  dragon: ['fire_drake', 'golem', 'skeleton', 'ice_drake', 'golem_guardian', 'poison_drake', 'skeleton_archer', 'golem_gunner', 'skeleton'],
  // The Lich of Ehramast: thralls up front, with a mix of the dead it commands behind them
  // (a priest, a bowman, a wraith and a knight to guard it).
  lich: ['thrall', 'skeleton_archer', 'thrall', 'bone_priest', 'thrall', 'wraith', 'undead_knight', 'necromancer'],
}

/** Used when no tag of the villain has minions listed. */
export const DEFAULT_MINIONS = MINIONS_BY_TAG.undead
