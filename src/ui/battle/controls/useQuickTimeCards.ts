/**
 * useQuickTimeCards: the quick-time card waiting to be played, if any (part
 * of useBattleControls.ts). Some moves don't go to the rules straight away:
 *
 * - a spell (not a miracle) pops up the casting card first (CastCard.tsx),
 * - a normal attack with a ranged weapon, or the default captain's pistol, pops up the aiming card (AimCard.tsx),
 * - a normal attack with a melee weapon pops up the strike card (StrikeCard.tsx).
 *
 * The move waits here until its card's game is done; then the finish function
 * sends it to the rules with how the game went. While a card is up, nothing
 * else on the grid can be done (`cardUp`).
 */
import { useState } from 'react'
import { findUnit, type Battle } from '../../../battle/battleState'
import type { AimAttempt } from '../../../battle/minigames/aimAttempt'
import type { CastAttempt } from '../../../battle/minigames/castAttempt'
import type { Tile } from '../../../battle/grid'
import type { SpellId } from '../../../battle/magic/spells'
import type { StrikeAttempt } from '../../../battle/minigames/strikeAttempt'
import type { BattleUnit } from '../../../battle/units'
import { needsAimingGame, shotActionFor, type PendingShot } from '../minigames/aim/aimCard'
import { castActionFor, needsCastingGame, type PendingCast } from '../minigames/spell/castCard'
import { needsStrikeGame, strikeActionFor, type PendingStrike } from '../minigames/strike/strikeCard'
import type { SendBattleAction } from './battleActions'
import { isTalentMove, type Move } from './battleModes'

export interface QuickTimeCards {
  /** The spell waiting on the casting game (the casting card is up), or null. */
  casting: PendingCast | null
  /** The ranged attack waiting on the aiming game (the aiming card is up), or null. */
  shot: PendingShot | null
  /** The melee attack waiting on the strike game (the strike card is up), or null. */
  strike: PendingStrike | null
  /** True while any of the three cards is up. */
  cardUp: boolean
  /** Puts up the card a move on a unit needs. False when the move needs no card (send it straight away). */
  startCardFor: (unit: BattleUnit, move: Move, target: BattleUnit) => boolean
  /** Puts up the casting card for an aimed spell (Fireball...) at a tile. False when it needs no card. */
  startAimedCastCard: (unit: BattleUnit, spell: SpellId, tile: Tile) => boolean
  finishCast: (attempt: CastAttempt) => void
  finishShot: (aim: AimAttempt) => void
  finishStrike: (strike: StrikeAttempt) => void
}

/** A pending move only counts while the battle is on and the one doing it is still there, so a card can never get stuck. */
const stillOn = <Pending extends { unit: string }>(pending: Pending | null, battle: Battle): Pending | null => {
  return pending && battle.result === 'fighting' && findUnit(battle, pending.unit) ? pending : null
}

/** The shot waiting on the aiming card: marked as the pistol's for the default captain's Shoot. */
const pendingShot = (unit: BattleUnit, move: Move, target: BattleUnit): PendingShot => {
  return move === 'pistol' ? { unit: unit.id, target: target.id, pistol: true } : { unit: unit.id, target: target.id }
}

export const useQuickTimeCards = (battle: Battle, send: SendBattleAction): QuickTimeCards => {
  const [castChosen, setCasting] = useState<PendingCast | null>(null)
  const [shotChosen, setShot] = useState<PendingShot | null>(null)
  const [strikeChosen, setStrike] = useState<PendingStrike | null>(null)
  const casting = stillOn(castChosen, battle)
  const shot = stillOn(shotChosen, battle)
  const strike = stillOn(strikeChosen, battle)

  /** A spell starts the casting game, a ranged attack the aiming game, a melee attack the strike game. */
  const startCardFor = (unit: BattleUnit, move: Move, target: BattleUnit) => {
    // Vairess's Fae talents have no quick-time game (and are aimed at a tile, not at a unit).
    if (isTalentMove(move)) return false
    if (needsCastingGame(move)) setCasting({ unit: unit.id, spell: move, target: target.id })
    else if (needsAimingGame(unit, move)) setShot(pendingShot(unit, move, target))
    else if (needsStrikeGame(unit, move)) setStrike({ unit: unit.id, target: target.id })
    else return false
    return true
  }

  const startAimedCastCard = (unit: BattleUnit, spell: SpellId, tile: Tile) => {
    if (!needsCastingGame(spell)) return false
    setCasting({ unit: unit.id, spell, at: tile })
    return true
  }

  /** The casting card is done: send the spell with how its game went. */
  const finishCast = (attempt: CastAttempt) => {
    if (!casting) return
    send(castActionFor(casting, attempt))
    setCasting(null)
  }

  /** The aiming card is done: send the attack with where the shot went. */
  const finishShot = (aim: AimAttempt) => {
    if (!shot) return
    send(shotActionFor(shot, aim))
    setShot(null)
  }

  /** The strike card is done: send the attack with where the marker stopped. */
  const finishStrike = (stopped: StrikeAttempt) => {
    if (!strike) return
    send(strikeActionFor(strike, stopped))
    setStrike(null)
  }

  return {
    casting,
    shot,
    strike,
    cardUp: casting !== null || shot !== null || strike !== null,
    startCardFor,
    startAimedCastCard,
    finishCast,
    finishShot,
    finishStrike,
  }
}
