/**
 * Enemy stat blocks: how strong each kind of enemy is in a grid battle.
 *
 * The enemy kinds and names come from Quest (n's Godot game); the numbers
 * are first guesses, easy to change. Quest's special moves (an archer
 * shooting along its row, a slime splitting) aren't in yet. How each enemy
 * moves and who it goes after comes from its AI archetype (see aiArchetypes.ts).
 * A line picks one with behaves(), like `...behaves('raider', ['coward'])`;
 * an enemy that picks none is a 'brawler' (walks up to the nearest hero and hits them).
 *
 * - attack: physical hit power (like Strength plus a weapon)
 * - spellPower: magic hit power, for enemies whose attacks are magic
 * - defense / resistance: cut physical / magic damage taken
 * - agility: dodge chance against physical hits
 * - move: tiles per turn; range: how far away it can hit (1 = next to it)
 * - archetype: how its AI behaves, like 'guard' or 'shooter' (see aiArchetypes.ts)
 * - tags: the AI tags that go with it, its archetype's plus extras like 'coward' (behaves() fills both)
 * - enemyClass: its role, like 'tank' or 'priest' (see enemyClasses.ts), or null
 * - miraclePower, divinity, spells: for enemies that cast, like a priest's Heal
 * - cantMoveAndShoot: true for a rifleman, which only shoots on turns it stays put
 * - minRange: the closest it can hit (1 for nearly everything; a mortarman can't hit the tile next to it)
 * - arcs: true when its shots arc over mountains (a mortarman's shells)
 * - noDodge: true when it can't dodge hits at all (a mortarman lugging its mortar)
 * - flies: true for a flyer (the drakes): it flies over mountains and lakes and can land on them
 *   (see src/battle/flying.ts). Left out for everyone else.
 * - ability: what makes a special enemy special, like the wraith's life drain
 *   (see src/battle/abilities.ts). Plain enemies have none.
 * - weaponArt: the weapon picture drawn beside it on the grid
 * - outfit: for people (bandits), the armor and weapon they're drawn in, with
 *   the heroes' sprite layers instead of a sheet of their own. Left out for monsters.
 */
import type { AiTag } from '../battle/ai/tags'
import { behaves, type AiArchetypeId } from './aiArchetypes'
import type { DamageKind } from '../battle/attacks/combat'
import { ENEMY_CLASSES, type EnemyClass } from './enemyClasses'
import type { EnemyAbility } from '../battle/abilities/abilities'
import type { SpellId } from '../battle/magic/spells'
import type { Outfit } from '../battle/units'
import { FLAME_BREATH_SIZE } from './dragon'
import { MAX_LIVING_THRALLS, SUMMON_REACH, THRALL_KIND, THRALLS_PER_TURN } from './lich'
import { PISTOL_ATTACK, PISTOL_RANGE } from './boarding'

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
  minRange: number
  arcs: boolean
  noDodge: boolean
  attackKind: DamageKind
  /** How its AI behaves (see aiArchetypes.ts). Set it, and tags, with behaves(). */
  archetype: AiArchetypeId
  /** Its AI tags: its archetype's, then extras like 'coward' (see src/battle/ai/tags.ts). */
  tags: AiTag[]
  enemyClass: EnemyClass | null
  miraclePower: number
  divinity: number
  spells: SpellId[]
  cantMoveAndShoot: boolean
  /**
   * The weapon picture drawn beside it on the grid, as a path under public/art/
   * (like 'gear/hunting-bow' or 'enemy-weapons/spear'), or null for monsters
   * whose bodies already show what they are (a wraith, a slime).
   * Its own picture is public/art/enemies/<kind>.svg, drawn by scripts/draw-enemy-art.mjs.
   */
  weaponArt: string | null
  /** What makes it special (see src/battle/abilities.ts), or null for a plain enemy. */
  ability: EnemyAbility | null
  /**
   * True if it hits back after a hero's melee hit (a counter attack, see src/battle/counterAttack.ts):
   * enemies with light weapons (clubs, short swords), and every boss.
   */
  counterAttack?: boolean
  /** For a person, like a bandit: the armor and weapon it's drawn in (the heroes' sprite layers). Left out for monsters. */
  outfit?: Outfit
  /** True for a flyer (the drakes): it flies over mountains and lakes, and can land on them (see src/battle/flying.ts). */
  flies?: boolean
  /**
   * True if it can walk through tiles where other units stand (heroes, troops, its own side), though it
   * still has to stop on an empty tile, and carts and doors still block it (the chaos siren). Left out for the rest.
   */
  passesThroughUnits?: boolean
  /**
   * True if it heals at the end of a turn on which it neither walked nor attacked (the chaos siren,
   * see src/battle/restHeal.ts; how much is in src/config/restHeal.ts). Left out for the rest.
   */
  restHeals?: boolean
}

/**
 * How many more tiles a mounted enemy (one riding a horse or a beast) moves each turn
 * than it would on foot. A first guess: big, so riders can cross most of the map in a turn or two.
 */
export const MOUNTED_EXTRA_MOVE = 4

/**
 * How far each mounted enemy would walk on foot; its move is this plus MOUNTED_EXTRA_MOVE.
 * First guesses: a knight in plate and a troll walk 2, like the other heavy enemies; a skeleton walks 3.
 */
export const FOOT_MOVE: Record<string, number> = {
  mounted_undead_knight: 2,
  mounted_skeleton: 3,
  mounted_troll: 2,
  // The chaos siren on her black pegasus: a quick demon even on foot.
  chaos_siren: 4,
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
    minRange: 1,
    arcs: false,
    noDodge: false,
    attackKind: 'physical',
    ...behaves('brawler'),
    enemyClass: null,
    miraclePower: 0,
    divinity: 0,
    spells: [],
    cantMoveAndShoot: false,
    weaponArt: null,
    ability: null,
    ...stats,
  }
}

/** An enemy of a class: the class's numbers first, then what's different about this kind. */
function classEnemy(name: string, enemyClass: EnemyClass, stats: Partial<EnemyStats> = {}): EnemyStats {
  return enemy(name, { ...ENEMY_CLASSES[enemyClass], enemyClass, ...stats })
}

/** What every drake shares (see the drakes at the end of ENEMIES). First guesses: fast, medium HP, a little hard to pin down. */
const DRAKE: Partial<EnemyStats> = { hp: 12, defense: 1, resistance: 2, agility: 4, move: 5, ...behaves('raider'), flies: true }

/** Every kind of enemy, by the id quest events use (like { "spawn": "bone_hound" }). */
export const ENEMIES: Record<string, EnemyStats> = {
  skeleton: enemy('Skeleton', { hp: 12, weaponArt: 'enemy-weapons/rusty-sword', counterAttack: true }),
  skeleton_archer: classEnemy('Skeleton archer', 'archer', { weaponArt: 'gear/hunting-bow' }),
  skeleton_rifleman: classEnemy('Skeleton rifleman', 'rifleman', { weaponArt: 'gear/musket' }),
  spearman: classEnemy('Shield spearman', 'tank', { hp: 14, defense: 3, agility: 1, move: 3, range: 2, weaponArt: 'enemy-weapons/spear' }),
  armored_skeleton: classEnemy('Armored skeleton', 'tank', { hp: 14, attack: 4, weaponArt: 'gear/great-axe' }),
  bone_hound: classEnemy('Bone hound', 'assassin', { hp: 8, attack: 3, agility: 5, ...behaves('stalker', ['coward']) }),
  bone_priest: classEnemy('Bone priest', 'priest', { weaponArt: 'gear/holy-mace' }),
  rock_troll: enemy('Rock troll', { hp: 16, attack: 7, defense: 2, agility: 0, move: 2, range: 3, ...behaves('lobber'), weaponArt: 'enemy-weapons/rock', ability: { kind: 'splash', share: 0.5 } }),
  club_troll: enemy('Club troll', { hp: 20, attack: 5, defense: 2, agility: 0, move: 2, weaponArt: 'gear/wooden-club', counterAttack: true }),
  ice_wizard: enemy('Ice wizard', { hp: 10, attack: 0, spellPower: 3, resistance: 2, range: 3, attackKind: 'magic', ...behaves('shooter', ['vulnerable']), weaponArt: 'enemy-weapons/ice-staff', ability: { kind: 'chill', mp: 2 } }),
  necromancer: enemy('Necromancer', { hp: 12, attack: 0, spellPower: 3, resistance: 3, move: 2, range: 3, attackKind: 'magic', ...behaves('shooter', ['vulnerable', 'coward']), weaponArt: 'enemy-weapons/skull-staff', ability: { kind: 'siphon', share: 0.5 } }),
  powder_keg: enemy('Powder keg skeleton', { hp: 6, attack: 7, defense: 0, ...behaves('bomber'), ability: { kind: 'blast', radius: 1 } }),
  wraith: enemy('Wraith', { hp: 10, defense: 0, resistance: 3, agility: 6, move: 4, ...behaves('mageHunter'), ability: { kind: 'lifeDrain', range: 3, amount: 2 } }),
  bog_slime: enemy('Bog slime', { hp: 18, defense: 2, agility: 0, move: 2, ...behaves('brawler', ['sentry']), ability: { kind: 'regenerate', amount: 2 } }),
  // A quick biter that hunts the weakest hero; its bite poisons (see src/battle/poison.ts). Numbers are guesses.
  giant_spider: enemy('Giant spider', { hp: 11, attack: 3, defense: 1, agility: 4, move: 4, ...behaves('stalker'), ability: { kind: 'poison' } }),
  grave_worm: enemy('Grave worm', { hp: 12, attack: 4, move: 4, ...behaves('stalker', ['sentry']) }),
  skeleton_mortarman: classEnemy('Skeleton mortarman', 'mortarman', { weaponArt: 'gear/mortar' }),
  troll_mortarman: classEnemy('Troll mortarman', 'mortarman', { hp: 18, attack: 9, defense: 2, weaponArt: 'gear/mortar' }),
  // An undead knight: a big skeleton in heavy plate. A tank (so it guards frail allies), very slow and very
  // hard to hurt, and its sword hits back after a melee hit.
  undead_knight: classEnemy('Undead knight', 'tank', { hp: 24, attack: 5, defense: 7, agility: 0, move: 2, weaponArt: 'enemy-weapons/rusty-sword', counterAttack: true }),
  // Riders: each moves MOUNTED_EXTRA_MOVE tiles further than it would on foot (FOOT_MOVE, above).
  // A mounted undead knight on a horse: a raider, so it rides down the adventurer easiest to kill
  // (least HP left and least defense, see huntScore in src/battle/ai/choices/targeting.ts).
  mounted_undead_knight: enemy('Mounted undead knight', { hp: 20, attack: 5, defense: 5, agility: 1, move: FOOT_MOVE.mounted_undead_knight + MOUNTED_EXTRA_MOVE, ...behaves('raider'), weaponArt: 'gear/lance-and-shield' }),
  // A skeleton on a bony horse: light and the fastest thing on the field, but easy to knock down.
  mounted_skeleton: enemy('Mounted skeleton', { hp: 12, attack: 3, defense: 1, agility: 3, move: FOOT_MOVE.mounted_skeleton + MOUNTED_EXTRA_MOVE, ...behaves('rider'), weaponArt: 'enemy-weapons/spear' }),
  // A troll riding a big elephant-like beast: lots of HP and heavy blows, but it can't dodge much.
  mounted_troll: enemy('Mounted troll', { hp: 30, attack: 7, defense: 3, agility: 0, move: FOOT_MOVE.mounted_troll + MOUNTED_EXTRA_MOVE, ...behaves('rider'), weaponArt: 'gear/wooden-club' }),
  // Bandits: people who rob convoys and raid villages (see src/config/fights.ts). They're drawn
  // like heroes, in the armor and weapon of their outfit, so they need no sprite sheet of their own.
  // Their armor is bandit armor (src/config/banditArmor.ts), never armor a player can own.
  bandit: enemy('Bandit', { hp: 11, attack: 3, agility: 3, weaponArt: 'gear/short-sword', counterAttack: true, outfit: { armor: 'bandit-jerkin', weapon: 'short-sword' } }),
  bandit_archer: classEnemy('Bandit archer', 'archer', { weaponArt: 'gear/hunting-bow', outfit: { armor: 'bandit-scout-wrap', weapon: 'hunting-bow' } }),
  // A big one with an axe: slow to dodge in its scrap mail, but it hits hard. A brute, so it charges (no guardian: it breaks gates).
  bandit_brute: enemy('Bandit brute', { hp: 16, attack: 5, defense: 2, agility: 1, weaponArt: 'gear/great-axe', outfit: { armor: 'bandit-scrap-mail', weapon: 'great-axe' } }),
  bandit_musketeer: classEnemy('Bandit musketeer', 'rifleman', { weaponArt: 'gear/musket', outfit: { armor: 'bandit-shadow-suit', weapon: 'musket' } }),
  // Automatons: Dr Warmachine's brass-and-steel robots, which float on a rolling iron ball instead of legs.
  // The same four roles as the skeletons (sword, bow, musket, mortar), but riveted plate makes them a bit
  // tougher (+2 or +3 HP, +1 defense), and the ball makes them slow (move 2) and bad at dodging (agility 0 or 1).
  // All the numbers are first guesses.
  automaton: enemy('Automaton', { hp: 15, attack: 3, defense: 2, agility: 1, move: 2, weaponArt: 'gear/short-sword', counterAttack: true }),
  automaton_archer: classEnemy('Automaton archer', 'archer', { hp: 11, defense: 1, agility: 1, move: 2, weaponArt: 'gear/hunting-bow' }),
  automaton_rifleman: classEnemy('Automaton rifleman', 'rifleman', { hp: 11, defense: 1, agility: 0, move: 2, weaponArt: 'gear/musket' }),
  automaton_mortarman: classEnemy('Automaton mortarman', 'mortarman', { hp: 11, defense: 1, weaponArt: 'gear/mortar' }),

  // --- Golems (Naeruhn's quests) ---
  // Rock golems: the toughest enemies (more defense than any other kind, checked in
  // src/config/tests/golems.test.ts) but stiff and slow, with agility 0 or 1, so they
  // never use bows. Stone shrugs off swords but not magic, so their resistance stays 0.
  // Every number here is a first guess.
  // A golem: a brute that smashes the nearest adventurer with a stone club, and hits back.
  golem: enemy('Rock golem', { hp: 18, attack: 5, defense: 8, agility: 0, move: 2, weaponArt: 'enemy-weapons/stone-club', counterAttack: true }),
  // A golem guardian: a tank with a slab of stone for a shield and a maul, guarding frail allies.
  golem_guardian: classEnemy('Golem guardian', 'tank', { hp: 22, attack: 4, defense: 10, agility: 0, move: 2, weaponArt: 'enemy-weapons/stone-maul-and-shield' }),
  // A golem gunner: a rifleman with a musket (it can't move and shoot in the same turn).
  golem_gunner: classEnemy('Golem gunner', 'rifleman', { hp: 14, attack: 6, defense: 8, agility: 1, move: 2, weaponArt: 'gear/musket' }),
  // --- Drakes (Naeruhn the dragon's brood) ---
  // Small winged drakes: fast flyers (over mountains and lakes, see src/battle/flying.ts) with medium HP,
  // and raiders ("Mobile, Attacks Weak, Single Target"), so they swoop on the hero easiest to kill (least HP left and least Toughness).
  // Each bites up close in its own way. Every number here is a first guess.
  // A fire drake's bite is fire: a magic hit, cut by the target's resistance (Wisdom), not their armor.
  fire_drake: enemy('Fire drake', { ...DRAKE, attack: 0, spellPower: 4, attackKind: 'magic' }),
  // An ice drake's bite is frost: a magic hit that also slows the target's next turn (see src/battle/slow.ts).
  ice_drake: enemy('Ice drake', { ...DRAKE, attack: 0, spellPower: 3, attackKind: 'magic', ability: { kind: 'slow' } }),
  // A poison drake's bite poisons, like the giant spider's (see src/battle/poison.ts).
  poison_drake: enemy('Poison drake', { ...DRAKE, hp: 11, attack: 3, agility: 5, ability: { kind: 'poison' } }),
  // --- Chaos siren ---
  // A horned, bat-winged demon on a black pegasus. A rider, so she moves MOUNTED_EXTRA_MOVE more than on foot,
  // and she flies past anyone in her way (passesThroughUnits). A raider like the drakes, she hunts the easiest hero
  // to kill, runs once badly hurt (the extra 'coward' tag), and heals when she stays still (restHeals, see src/battle/restHeal.ts).
  // Her stats are guesses: frail for a rider, but quick to dodge.
  chaos_siren: enemy('Chaos siren', {
    hp: 14,
    attack: 4,
    defense: 1,
    resistance: 2,
    agility: 5,
    move: FOOT_MOVE.chaos_siren + MOUNTED_EXTRA_MOVE,
    ...behaves('raider', ['coward']),
    passesThroughUnits: true,
    restHeals: true,
  }),
  // --- Thralls (the Lich of Ehramast's risen dead) ---
  // A thrall: a fresh corpse the lich drags out of the ground, rotting grey-green skin in rags. It shambles
  // (move 2) at the nearest hero and claws weakly: less HP, attack and defense than a plain skeleton, and
  // too stiff to dodge. Dangerous only in numbers. Every number is a first guess.
  thrall: enemy('Thrall', { hp: 8, attack: 2, defense: 0, resistance: 0, agility: 0, move: 2, ...behaves('brawler') }),
  // --- Pirates on deck (boarding battles only, see src/battle/boarding/) ---
  // A pirate rifleman: a rifleman (it can't move and shoot) in a gunner's coat. It carries potions
  // to heal the pirate next to it (see src/battle/boarding/potions.ts). Drawn with the hero layers, like a bandit.
  pirate_rifleman: classEnemy('Pirate rifleman', 'rifleman', { weaponArt: 'gear/musket', outfit: { armor: 'pirate-gunner-coat', weapon: 'musket' } }),
  // A pirate deckhand: the crew fight only with wooden clubs (n). Weak and quick, and the club hits back. Numbers are guesses.
  pirate_deckhand: enemy('Pirate deckhand', { hp: 9, attack: 2, agility: 3, weaponArt: 'gear/wooden-club', counterAttack: true, outfit: { armor: 'pirate-deck-rags', weapon: 'wooden-club' } }),
  // The Pirate Captain (n): a pistol and a sword, and both each turn (see src/battle/boarding/pirateCaptain.ts).
  // Its normal attack is the sword (range 1), so it walks up close; its pistol reaches half a musket's
  // range with a musket's punch (src/config/boarding.ts). Beat it and the pirates' ship is yours.
  // A brawler (walks up to the nearest foe). Its own sprite sheet (enemies/pirate_captain.png) shows both weapons. HP and attack are guesses.
  pirate_captain: enemy('Pirate Captain', {
    hp: 24,
    attack: 5,
    defense: 2,
    agility: 3,
    move: 3,
    counterAttack: true,
    ability: { kind: 'pistolAndSword', pistolRange: PISTOL_RANGE, pistolAttack: PISTOL_ATTACK },
  }),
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
  // of heroes (see src/battle/ai/choices/biggestGroup.ts). All the numbers are first guesses.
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

/** The weapon picture beside every boss on the grid (see weaponArt above). */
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
