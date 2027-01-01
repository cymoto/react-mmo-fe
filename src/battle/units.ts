/**
 * Battle units: the adventurers and enemies standing on the grid.
 *
 * A unit is plain data, like everything in the game state. It holds the
 * fighting numbers worked out when the battle starts (stats plus gear plus
 * quest stat changes), so the battle rules don't need to look anything up.
 *
 * This file says what a unit is. Making one is in party/adventurerUnit.ts (an
 * adventurer) and enemies/enemyUnits.ts (an enemy kind or a villain).
 * Losing and gaining HP is in hitPoints.ts.
 */
import type { AiBrain } from './ai/brain'
import type { AmmoKind, GearId } from '../gear/gear'
import type { DamageKind } from './attacks/combat'
import type { BanditArmorId } from '../config/banditArmor'
import type { TroopOutfitId } from '../config/troopOutfits'
import type { EnemyAbility } from './abilities/abilities'
import type { Tile } from './grid'
import type { SpellId, SpellSchool } from './magic/spells'
import type { HeroLook } from '../heroes/heroLook'
import type { Facing } from './board/facing'
import type { ItemBag } from '../items/items'
import type { PlayMark } from './scenes/enemyWalks'
import type { UniqueHeroId } from '../config/uniqueHeroes'
import type { FaeTalentId } from '../config/faeTalents'
// These numbers live in the config files (src/config/), so they're easy to change.
import { BASE_MOVE, AGILITY_PER_EXTRA_MOVE } from '../config/combat'

export type Side = 'party' | 'enemy'

export interface BattleUnit {
  /** The adventurer's id (like "a3"), "e1", "e2"... for enemies, or "boss". */
  id: string
  side: Side
  name: string
  /** "adventurer", "boss" (or a villain's own picture, like "dr_warmachine"), or the enemy kind like "skeleton". Screens use it to pick a picture. */
  kind: string
  tile: Tile
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  divinity: number
  maxDivinity: number
  /** Physical hit power: Strength (Agility with a dagger) plus weapon. */
  attack: number
  /** Spell power: Intelligence plus gear. */
  spellPower: number
  /** Miracle power: Faith plus gear. */
  miraclePower: number
  /**
   * The kinds of magic this unit casts weakly, because it isn't holding the weapon that
   * powers them (a hero without an oak staff has 'spell', one without a holy mace has
   * 'miracle'; see src/battle/magic/castingFocus.ts). Left out for enemies, garrison troops
   * and battles saved before this rule: they cast at full strength.
   */
  weakSchools?: SpellSchool[]
  /** Cuts physical damage taken: Toughness plus armor. */
  defense: number
  /** Cuts magic damage taken: Wisdom. Also how much MP comes back each turn (half of it). */
  resistance: number
  /** Dodge chance against physical hits. */
  agility: number
  /**
   * The adventurer's own Toughness and Strength (after gear and the quest's changes): a tough, strong
   * fighter's marker wanders less in the strike game (see src/config/strikeGame.ts). Left out for enemies,
   * and in battles saved before the strike game, which counts as 0.
   */
  toughness?: number
  strength?: number
  attackKind: DamageKind
  /** How far away a normal attack reaches, in steps (1 = next to you). */
  attackRange: number
  /** The closest a normal attack can hit, in steps. 1 for almost everything; a mortar can't hit anyone within 4. */
  minAttackRange: number
  /** True with a mortar: its shots arc over mountains. */
  arcs: boolean
  /** True with a mortar: this unit can't dodge hits. */
  noDodge: boolean
  /** How many more of your turns this unit's Barrier miracle lasts (see barrier.ts). 0 means no Barrier. */
  barrierTurns: number
  /** How many more of your turns this unit's Haste spell lasts (see haste.ts). 0 means not hasted. */
  hasteTurns: number
  /**
   * How many more of its side's turns this unit stays poisoned by a giant spider's bite (see poison.ts).
   * 0 or missing (battles saved before poison) means not poisoned.
   */
  poisonTurns?: number
  /**
   * How many more of your turns this unit stays slowed by an ice drake's frost bite (see slow.ts).
   * 0 or missing (battles saved before it) means not slowed.
   */
  slowTurns?: number
  /**
   * True for a flyer (the drakes): it flies over mountains and lakes (see flying.ts).
   * Left out for everyone else, and in battles saved before flying, which counts as false.
   */
  flies?: boolean
  /**
   * How many more of your turns this unit's Determination miracle lasts (see determination.ts).
   * 0 or left out (battles saved before it) means none.
   */
  determinationTurns?: number
  /**
   * For a unit that came onto the board mid-turn (a thrall the lich raises): the walk and scene
   * that had been written down when it rose (see playMarkNow in scenes/enemyWalks.ts). The board
   * only draws it once the playback has got that far, so it shows up after the lich has walked
   * there. Left out for everyone else (and in older saves): always drawn.
   */
  appearsAfter?: PlayMark
  /** What each of this adventurer's attacks uses up from the battle's supplies (like 1 arrow), or null. Enemies have none. */
  ammo: { kind: AmmoKind; perAttack: number } | null
  /** How many tiles the unit can walk each turn. */
  moveRange: number
  spells: SpellId[]
  /** True with a lance and shield: enemy hits on this unit bring up the parry arrow game (see parry.ts). */
  canParry: boolean
  /**
   * True if this unit hits back at a melee attacker (see counterAttack.ts): a hero with a light weapon or
   * the lance and shield (only after parrying every arrow), an enemy with a light weapon, or a boss.
   * Battles saved before counter attacks don't have it, which counts as false.
   */
  counterAttack: boolean
  /** True with a musket (or for an enemy rifleman): it can't attack on a turn it has walked. */
  cantMoveAndShoot: boolean
  /** True once the unit has walked this turn (or acted, which ends its move too). */
  moved: boolean
  /** True once the unit has attacked, cast or waited this turn. It's greyed out until next turn. */
  acted: boolean
  /** Where the unit stood before walking this turn, so the move can be taken back before acting. */
  movedFrom: Tile | null
  /** The adventurer's one weapon (for its picture), or null. Enemies have none here. */
  weapon: GearId | null
  /** A special enemy's ability, like the wraith's life drain (see abilities.ts), or null. Adventurers have none. */
  ability: EnemyAbility | null
  /** An enemy's AI tags and current mode (see src/battle/ai). Adventurers are controlled by players, so theirs is null. */
  ai: AiBrain | null
  /**
   * What the unit wears, for its picture, when there's no adventurer to look it up on:
   * garrison troops (see troops.ts) and human enemies like bandits. Left out for
   * adventurers (their armor is on the adventurer) and for monsters (they have their own sheet).
   */
  outfit?: Outfit | null
  /**
   * A hero's face, skin and hair, for their picture (see src/heroes/heroLook.ts). Set only for
   * heroes; troops, enemies, structures and battles saved before looks leave it out.
   */
  look?: HeroLook
  /**
   * Set for a thing rather than a person: the convoy cart or a gate door (see structures.ts).
   * It never acts, blocks its tile for everyone, and only enemies can hit it. Left out for everyone else.
   */
  structure?: StructureKind | null
  /**
   * For a convoy cart only: how many hits have done it damage this battle. Each one spills
   * some of that cart's share of the load (CART_LOAD_LOSS_PER_HIT, see map/raids/cartLoad.ts). Left out until it's hit.
   */
  hitsTaken?: number
  /**
   * True if it can walk through tiles where other units stand, though it must stop on an empty tile
   * (the chaos siren, see blocksWalkingFor in structures.ts). Left out for everyone else, which counts as false.
   */
  passesThroughUnits?: boolean
  /**
   * True if it heals at the end of a turn on which it neither walked nor attacked (the chaos siren,
   * see restHeal.ts). Left out for everyone else, which counts as false.
   */
  restHeals?: boolean
  /**
   * True if the battle is lost the moment this unit falls, whoever else is still standing
   * (the player's own character on a quest, see quests/battleStop.ts). Left out for everyone else, which counts as false.
   */
  mustSurvive?: boolean
  /**
   * True for a ship's captain in a boarding battle (a hero, or the Pirate Captain; see
   * src/battle/boarding/). The side whose captain falls loses at once (see withResult in battleState.ts).
   * Left out for everyone else, which counts as false.
   */
  captain?: boolean
  /**
   * The items this unit carries into the fight, like { potion: 2 } (see src/items/): a hero's
   * own items from the Barracks, or a pirate rifleman's potions on deck. Using one takes it out
   * (see src/items/battleItems.ts). Left out for everyone else, which counts as none.
   */
  items?: ItemBag
  /**
   * Which way the unit looks on the board, left or right (see board/facing.ts; read it with
   * facingOf). Left out until the unit first turns, and in battles saved before facing: then
   * the party faces right and the enemies left.
   */
  facing?: Facing
  /**
   * The facing the unit had before this turn's walk, so taking the walk back turns it back too.
   * Only looked at while `movedFrom` is set.
   */
  facingBeforeMove?: Facing
  /**
   * For a unit with a pistol and a sword on your side (the default captain on a ship's deck): what it has
   * used so far this turn, since Shoot and Attack are two actions it can take with a walk between them
   * (see boarding/captainTurn.ts). Left out at the start of each turn, for everyone else, and in battles
   * saved before it: nothing used yet.
   */
  splitTurn?: SplitTurn
  /**
   * Set only for a unique hero (like 'noelani', see src/config/uniqueHeroes.ts): which one this unit is,
   * so the battle rules can find their own abilities (Noelani's twin pistols and Dash, see
   * src/uniqueHeroes/combat/). Left out for everyone else and in older saves: an ordinary unit.
   */
  uniqueHeroId?: UniqueHeroId
  /**
   * A unique hero with Dash (Noelani): how many more of her turns until she can Dash again (set to the
   * config's `dash.cooldownTurns` when she dashes, one less at the start of each of your turns, see
   * src/uniqueHeroes/combat/dashWait.ts). Kept on the unit so a battle saved mid-fight keeps it.
   * Left out (and in older saves): Dash is ready.
   */
  dashWait?: number
  /**
   * A unique hero with Fae talents (Vairess): her talents in menu order, copied from the config when
   * her unit is made (see src/uniqueHeroes/heroUnit.ts). The talent rules (src/uniqueHeroes/combat/talents/)
   * and her menu ("Fae talents" in place of Spell and Miracle) read it. Left out for everyone else and in older saves: none.
   */
  talents?: FaeTalentId[]
  /**
   * Her Fae talents' cooldowns: how many more of her turns until each one can be used again (set to the
   * talent's `cooldownTurns` when she uses it, one less at the start of each of your turns; see
   * src/uniqueHeroes/combat/talents/talentWaits.ts). A talent left out is ready. Left out (and in older saves): all ready.
   */
  talentWaits?: Partial<Record<FaeTalentId, number>>
  /**
   * How many more of your turns this unit is covered in Vairess's Fairydust: each of its attacks and
   * spells has an extra chance to miss (see src/uniqueHeroes/combat/talents/faeStatuses.ts). 0 or left out: not dusted.
   */
  dustedTurns?: number
  /** How many more of your turns Vairess's Sparkleshield halves all the damage she takes. 0 or left out: none. */
  sparkleTurns?: number
  /** How many more of your turns Vairess's Fae trick turns the first hit that would kill her into a dodge. 0 or left out: none. */
  faeTrickTurns?: number
  /**
   * Penelope's Bodyguard (n): the id of the ally she guards, set on HER unit. Every hit meant for that ally
   * lands on her instead, until the start of your next turn, or until either leaves the other's side or
   * falls (see src/uniqueHeroes/combat/guardLinks.ts). Left out (and in older saves): she guards nobody.
   */
  guarding?: string
  /** The other half of the link, set on the guarded ally: the id of the unit guarding them. Left out: nobody guards them. */
  guardedBy?: string
}

/** What the default captain (or Noelani, see src/uniqueHeroes/combat/) has used so far this turn (see splitTurn above). */
export interface SplitTurn {
  /** True once he has fired his pistol (Shoot) this turn. */
  shot: boolean
  /** True once he has swung his sword (Attack) this turn. */
  slashed: boolean
  /** How many tiles of his move he walked before his last action: only the rest is left to walk. */
  stepsUsed: number
  /** A unique hero with twin pistols (Noelani): how many shots she has fired this turn. Left out: none. */
  shotsFired?: number
  /**
   * A unique hero who either attacks or uses one Fae talent each turn, never both (Vairess, n):
   * true once she has punched this turn (see src/uniqueHeroes/combat/lunge.ts). It blocks her talents
   * and a second punch until your next turn. Left out: not yet.
   */
  attacked?: boolean
  /**
   * The same rule the other way round: true once she has used a Fae talent this turn (see
   * src/uniqueHeroes/combat/talents/). It blocks a punch and any other talent until your next turn.
   * Left out: not yet. (Both are read through src/uniqueHeroes/combat/oneAction.ts.)
   */
  talentUsed?: boolean
  /**
   * A unique hero with Bodyguard (Penelope, n): true once she has used it this turn. Like an attack, it uses
   * up her one action (n: guard OR attack), so it blocks her attack and a second Bodyguard until your next
   * turn (see src/uniqueHeroes/combat/oneAction.ts). Left out: not yet.
   */
  guarded?: boolean
}

/** The armor and weapon a unit is drawn in (gear ids, or null for none). */
export interface Outfit {
  /**
   * A troop wears armor from the gear list, or an outfit only troops wear (src/config/troopOutfits.ts);
   * a bandit wears bandit armor (src/config/banditArmor.ts). No player can own either of those.
   */
  armor: GearId | BanditArmorId | TroopOutfitId | null
  weapon: GearId | null
}

/** The things on a battle map that have HP but aren't people: the convoy's cart and the gate's doors. */
export type StructureKind = 'cart' | 'door'

// ---------------------------------------------------------------------------
// Small helpers for any unit
// ---------------------------------------------------------------------------

/** How many tiles a unit with this much Agility walks each turn: BASE_MOVE, plus 1 for every AGILITY_PER_EXTRA_MOVE. */
export const moveRangeFor = (agility: number): number => {
  return BASE_MOVE + Math.floor(agility / AGILITY_PER_EXTRA_MOVE)
}

/**
 * The number after the last dash at the end of a unit's id, for its name: "sailor-2" -> "2",
 * "troop-guard-12" -> "12". "" when the id doesn't end that way (like "boss").
 */
export const idNumber = (id: string): string => {
  return /-(\d+)$/.exec(id)?.[1] ?? ''
}

/** True while the unit still has HP. A fallen unit stays in the battle with 0 HP. */
export const isAlive = (unit: BattleUnit): boolean => {
  return unit.hp > 0
}

/** How every unit starts a battle: hasn't walked or acted, and has no Barrier or Haste. */
export const freshTurnState = (): Pick<BattleUnit, 'moved' | 'acted' | 'movedFrom' | 'barrierTurns' | 'hasteTurns'> => {
  return { moved: false, acted: false, movedFrom: null, barrierTurns: 0, hasteTurns: 0 }
}
