/**
 * Rewards and losses: supplies the party carries, and the quest's copper reward.
 *
 * - gainSupplies: { "gainSupplies": "arrows", "amount": 5 }  added to what the party carries.
 * - loseSupplies: { "loseSupplies": "gunpowder", "amount": 3 }  taken away, never below 0.
 * - copper:       { "copper": 200 }  added to the reward paid when the party comes home
 *                 (a negative number lowers it, never below 0).
 *
 * Supplies the party doesn't use go back to the kingdom when the quest ends (see questSupplies.ts).
 */
import { RESOURCE_LABELS, SUPPLY_KINDS, type SupplyKind } from '../../../map/resources'
import type { StoryContext } from '../context'
import { needsNumber, numberField, type EffectStep, type EffectType } from './effectType'
import { hintFor } from '../../../contentCheck/wordHints'

/** A supply effect needs a known supply kind and a number. */
const checkSupply = (step: EffectStep, name: string): string[] => {
  const known = (SUPPLY_KINDS as readonly string[]).includes(String(step[name]))
  return [...(known ? [] : [`has an unknown supply "${String(step[name])}"${hintFor(String(step[name]), SUPPLY_KINDS)}`]), ...needsNumber(step, 'amount')]
}

/** "arrows", "magic crystals". */
const supplyWord = (kind: SupplyKind): string => {
  return RESOURCE_LABELS[kind].toLowerCase()
}

/** Changes the reward's copper, never below 0, and says by how much it really changed. */
const changeCopper = (ctx: StoryContext, amount: number): string => {
  const before = ctx.run.reward.copper
  const after = Math.max(0, before + amount)
  ctx.run.reward = { ...ctx.run.reward, copper: after }
  return copperLine(after - before)
}

/** "The quest’s reward goes up by 300 copper." (also for 0), or "... goes down by 50 copper." */
export const copperLine = (change: number): string => {
  return change >= 0 ? `The quest’s reward goes up by ${change} copper.` : `The quest’s reward goes down by ${-change} copper.`
}

export const REWARD_EFFECTS: Record<string, EffectType> = {
  /** The party finds or is given supplies. */
  gainSupplies: {
    fields: ['amount'],
    check: (step) => checkSupply(step, 'gainSupplies'),
    run: (step, ctx) => {
      const kind = step.gainSupplies as SupplyKind
      const amount = Math.max(0, numberField(step, 'amount'))
      ctx.run.supplies[kind] += amount
      return `The party gains ${amount} ${supplyWord(kind)}.`
    },
  },
  /** The party loses supplies, but never more than it has. Nothing is said if it had none. */
  loseSupplies: {
    fields: ['amount'],
    check: (step) => checkSupply(step, 'loseSupplies'),
    run: (step, ctx) => {
      const kind = step.loseSupplies as SupplyKind
      const lost = Math.min(ctx.run.supplies[kind], Math.max(0, numberField(step, 'amount')))
      ctx.run.supplies[kind] -= lost
      return lost > 0 ? `The party loses ${lost} ${supplyWord(kind)}.` : undefined
    },
  },
  /** More (or less) copper when the party comes home. */
  copper: {
    fields: [],
    check: (step) => needsNumber(step, 'copper'),
    run: (step, ctx) => changeCopper(ctx, numberField(step, 'copper')),
  },
}
