/**
 * Grid battle actions. Each of these acts on one battle: the quest's (give
 * `quest`, the quest's id), a garrison fight's (give `fight`, the fight's
 * id, like "f2"; see map/raids/fights.ts), or the boarding battle inside a naval
 * fight's sea battle (give `boarding`, the naval fight's id, like "n2"; see
 * port/raids/navalFightBattles.ts). `boarding` wins over `fight`, and `fight` over `quest`.
 */
import type { Tile } from '../../battle/grid'
import type { AimAttempt } from '../../battle/minigames/aimAttempt'
import type { StrikeAttempt } from '../../battle/minigames/strikeAttempt'
import type { CastAttempt } from '../../battle/minigames/castAttempt'

/** Which battle a battle command is for. */
export interface BattleTarget {
  /** The quest under way's id, like "q3", for the quest's battle. */
  quest?: string
  /** A fight's id, like "f2", for a garrison fight's battle. */
  fight?: string
  /** A naval fight's id, like "n2", for the boarding battle going on in its sea battle. */
  boarding?: string
  /** An aid quest's id, like "aid2", for the boarding battle going on in its sea fight (see quests/aid/aidSea.ts). */
  aidBoarding?: string
}

/** Battle: walk an adventurer to a tile on the grid. */
export interface MoveUnitAction extends BattleTarget {
  type: 'moveUnit'
  /** The adventurer's id, like "a3". */
  unit: string
  to: Tile
  player: string
}

/** Battle: take back a move, as long as the adventurer hasn't acted yet. */
export interface CancelMoveAction extends BattleTarget {
  type: 'cancelMove'
  unit: string
  player: string
}

/** Battle: hit an enemy in reach. */
export interface AttackUnitAction extends BattleTarget {
  type: 'attackUnit'
  unit: string
  /** The enemy's id, like "e2" or "boss". */
  target: string
  /** How the aiming game went (ranged attacks only; see battle/aimAttempt.ts). Left out, it's a plain attack. */
  aim?: AimAttempt
  /** How the strike game went (melee attacks only; see battle/strikeAttempt.ts). Left out, it's a plain attack. */
  strike?: StrikeAttempt
  player: string
}

/** Battle: the default captain fires his pistol at an enemy in its reach (see battle/boarding/captainTurn.ts). */
export interface ShootPistolAction extends BattleTarget {
  type: 'shootPistol'
  unit: string
  /** The enemy's id, like "e2". */
  target: string
  /** How the aiming game went (see battle/aimAttempt.ts). Left out, it's a plain shot. */
  aim?: AimAttempt
  player: string
}

/** Battle: Noelani dashes in a straight line to a free tile (see src/uniqueHeroes/combat/dash.ts). */
export interface DashAction extends BattleTarget {
  type: 'dash'
  unit: string
  /** The tile she lands on: up to 6 tiles straight up, down, left or right. */
  to: Tile
  player: string
}

/**
 * Battle: Vairess uses one of her Fae talents (see src/uniqueHeroes/combat/talents/useFaeTalent.ts).
 * Fairydust and Blink are aimed at a tile (`target`); Sparkleshield and Fae trick go on herself (no target).
 */
export interface UseFaeTalentAction extends BattleTarget {
  type: 'useFaeTalent'
  unit: string
  /** The talent's id, like "fairydust" (see src/config/faeTalents.ts). */
  talent: string
  /** The tile for Fairydust (the centre of its 3x3 square) or Blink (where she lands). */
  target?: Tile
  player: string
}

/**
 * Battle: Penelope guards the ally next to her until the start of your next turn (see
 * src/uniqueHeroes/combat/bodyguard.ts): every hit meant for them lands on her.
 */
export interface BodyguardAction extends BattleTarget {
  type: 'bodyguard'
  unit: string
  /** The id of the ally she guards: a friendly unit on one of the 4 tiles next to her. */
  ally: string
  player: string
}

/** Battle: cast a spell or miracle on a target in range. */
export interface CastSpellAction extends BattleTarget {
  type: 'castSpell'
  unit: string
  /** The spell's id from battle/spells.ts, like "firebolt". */
  spell: string
  target: string
  /** How the casting game went (spells only; see battle/castAttempt.ts). Left out, it's a plain cast. */
  attempt?: CastAttempt
  player: string
}

/** Cast an aimed spell (Fireball, Lightning Bolt) at a tile on the grid instead of at one unit. */
export interface CastSpellAtAction extends BattleTarget {
  type: 'castSpellAt'
  unit: string
  spell: string
  /** For Fireball, the centre of the 3 x 3 square. For Lightning Bolt, any tile in the direction to shoot. */
  at: Tile
  /** How the casting game went (see battle/castAttempt.ts). Left out, it's a plain cast. */
  attempt?: CastAttempt
  player: string
}

/** Battle: the adventurer does nothing more this turn. */
export interface WaitUnitAction extends BattleTarget {
  type: 'waitUnit'
  unit: string
  player: string
}

/** Battle: end your turn, so the enemies take theirs. */
export interface EndTurnAction extends BattleTarget {
  type: 'endTurn'
  player: string
}

/**
 * Battle: give up, so the battle is lost just as if the party had been beaten (see
 * battle/turns/giveUp.ts). Only on your own turn; the battle's own loss rules do the rest.
 */
export interface GiveUpBattleAction extends BattleTarget {
  type: 'giveUpBattle'
  player: string
}

/** Battle: the answer to the parry arrow game, as the arrows pressed in order (like ["up", "left"]). */
export interface AnswerParryAction extends BattleTarget {
  type: 'answerParry'
  keys: string[]
  player: string
}

/** Battle: a unit uses one of the items it carries (a potion) on itself or someone in the item's reach. It doesn't end their go. */
export interface UseItemAction extends BattleTarget {
  type: 'useItem'
  /** The unit's id, like "a3". */
  unit: string
  /** The item's id, like "potion". */
  item: string
  /** Who it's used on: the unit's own id, or an ally's. */
  target: string
  player: string
}
