/**
 * commandCarriers: the small functions useBattleControls.ts hands out for each
 * click, step back and menu choice. Each one sends its command to the rules
 * (or first puts up the quick-time card the move needs) and moves the mode on.
 *
 * They're made here, outside the hook, so the hook itself only holds state and
 * wires things together. Deciding *what* a click means is clickDecision.ts's
 * job; these only carry out what it decided.
 */
import { canCastAt } from '../../../battle/magic/aimedSpells'
import type { Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { SpellId } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import { answerParryCommand, bodyguardCommand, cancelMoveCommand, castAtCommand, dashCommand, moveCommand, talentCommand, useItemCommand, waitCommand, walkCommand, type BattleCommand, type SendBattleAction } from './battleActions'
import type { ItemId } from '../../../items/items'
import { idle, isMenuOpen, menuUnitOf, startMoving, type Mode, type Move, type TalentMove } from './battleModes'
import type { StepBack } from './stepBack'
import type { ClickCommand } from './clickDecision'
import { startTargeting } from './keyboardTargeting'
import type { QuickTimeCards } from './useQuickTimeCards'
import { dashLandings } from '../../../uniqueHeroes/combat/dash'
import { sameTile } from '../../../battle/grid'
import type { FaeTalentId } from '../../../config/faeTalents'
import { talentAimTiles } from '../../../uniqueHeroes/combat/talents/useFaeTalent'

/** Sets the mode the battle controls are in (the hook's React state setter). */
export type SetMode = (mode: Mode) => void

/** What carrying out a click needs: the battle, the quick-time cards, and ways to send a command, change the mode and show an enemy's info. */
export interface ClickDoers {
  battle: Battle
  cards: QuickTimeCards
  send: SendBattleAction
  setMode: SetMode
  inspect: (enemyId: string) => void
}

/** Makes the function that does what decideClick said a click means: sends it to the rules (or puts up its card first) and moves the mode on. */
export const clickCarrier = ({ battle, cards, send, setMode, inspect }: ClickDoers): (command: ClickCommand) => void => {
  /** Casts the aimed spell at the tile if it can go there (after the casting game), and otherwise stays aiming. */
  const aimAt = (unit: BattleUnit, spell: SpellId, tile: Tile) => {
    if (!canCastAt(battle, unit, spell, tile)) return
    if (!cards.startAimedCastCard(unit, spell, tile)) send(castAtCommand(unit.id, spell, tile))
    setMode(idle())
  }

  /** Uses a move on a unit: a quick-time card first when the move has one, and otherwise (a miracle) straight away. */
  const actOn = (unit: BattleUnit, move: Move, target: BattleUnit) => {
    if (!cards.startCardFor(unit, move, target)) send(moveCommand(unit, move, target))
    setMode(idle())
  }

  /**
   * Sends a command aimed at a tile, but only if the tile is one of those it can go to (otherwise the
   * unit keeps picking), and brings the unit's popup back up: neither a Dash nor a Fae talent ends its go.
   */
  const sendIfAllowed = (unit: BattleUnit, allowed: readonly Tile[], tile: Tile, command: BattleCommand) => {
    if (!allowed.some((one) => sameTile(one, tile))) return
    send(command)
    setMode({ kind: 'acting', unit: unit.id })
  }

  /** Noelani dashes to the tile if she can land there. */
  const dashTo = (unit: BattleUnit, tile: Tile) => {
    sendIfAllowed(unit, dashLandings(battle, unit), tile, dashCommand(unit.id, tile))
  }

  /** Vairess uses Fairydust or Blink on the tile if it can go there. */
  const talentAt = (unit: BattleUnit, talent: TalentMove, tile: Tile) => {
    sendIfAllowed(unit, talentAimTiles(battle, unit, talent), tile, talentCommand(unit.id, talent, tile))
  }

  /** Sends the move, then shows the adventurer walking along the route. */
  const walk = (unit: BattleUnit, tile: Tile, route: Tile[]) => {
    send(walkCommand(unit.id, tile))
    setMode({ kind: 'walking', unit: unit.id, path: route, step: 0 })
  }

  return (command) => {
    switch (command.kind) {
      case 'aim':
        return aimAt(command.unit, command.spell, command.tile)
      case 'dash':
        return dashTo(command.unit, command.tile)
      case 'talent':
        return talentAt(command.unit, command.talent, command.tile)
      case 'walk':
        return walk(command.unit, command.tile, command.route)
      case 'use':
        return actOn(command.unit, command.move, command.target)
      case 'inspect':
        return inspect(command.enemyId)
      case 'pick':
        return setMode(startMoving(command.unit))
      case 'letGo':
        return setMode(idle())
      case 'ignore':
        return
    }
  }
}

/** Makes the function that goes to the mode a step back says, first asking the rules to undo the walk when it says to. */
export const backStepper = (send: SendBattleAction, setMode: SetMode): (step: StepBack | null) => void => {
  return (step) => {
    if (!step) return
    if (step.cancelMoveOf) send(cancelMoveCommand(step.cancelMoveOf))
    setMode(step.next)
  }
}

/** The popup's choices: pick a move, use an item, wait, and answer the parry arrow game. (End turn is in the hook.) */
export interface MenuButtons {
  /** Pick Attack or a spell: then pick who it's for (already on the nearest target). */
  pickMove: (move: Move) => void
  /** Use an item on someone straight away. The menu stays up: using an item doesn't end the unit's go. */
  useItem: (item: ItemId, target: string) => void
  /** Vairess uses a Fae talent on herself (Sparkleshield, Fae trick) straight away. The menu stays up: she can still walk. */
  useTalent: (talent: FaeTalentId) => void
  /** Penelope guards an ally next to her straight away. The menu stays up: she can still walk. */
  bodyguard: (allyId: string) => void
  wait: () => void
  /** Sends the arrows pressed in the parry arrow game. */
  answerParry: (keys: string[]) => void
}

/** Makes the popup's choices for the adventurer whose menu is open (they do nothing while no menu is open). */
export const menuButtons = (battle: Battle, mode: Mode, selected: BattleUnit | undefined, send: SendBattleAction, setMode: SetMode): MenuButtons => {
  /** The adventurer whose menu is open, or null when no menu is open. */
  const menuUnit = menuUnitOf(mode)
  return {
    pickMove: (move) => {
      if (selected && isMenuOpen(mode)) setMode(startTargeting(battle, selected, move))
    },
    useItem: (item, target) => {
      if (menuUnit) send(useItemCommand(menuUnit, item, target))
    },
    useTalent: (talent) => {
      if (menuUnit) send(talentCommand(menuUnit, talent))
    },
    bodyguard: (allyId) => {
      if (menuUnit) send(bodyguardCommand(menuUnit, allyId))
    },
    wait: () => {
      if (!menuUnit) return
      send(waitCommand(menuUnit))
      setMode(idle())
    },
    answerParry: (keys) => send(answerParryCommand(keys)),
  }
}

/**
 * End turn and Give up: sends the command (from endTurnCommand or giveUpCommand) and lets go of
 * whoever was picked, but never while a casting, aiming or strike card is up (its game must finish first).
 */
export const whenNoCardIsUp = (cards: QuickTimeCards, send: SendBattleAction, setMode: SetMode, command: () => BattleCommand): (() => void) => {
  return () => {
    if (cards.cardUp) return
    send(command())
    setMode(idle())
  }
}
