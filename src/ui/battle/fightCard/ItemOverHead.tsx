/**
 * The item's picture rising over the head of the one using it, on a fight card (SceneCard in
 * FightCard.tsx hands it to the one acting): when a hero, or an enemy, uses an item like a
 * potion, its picture floats up over them for about a second and fades away.
 *
 * Which item and how long it takes are worked out in itemOverHead.ts (numbers in
 * src/config/itemOverHead.ts). The move itself is a CSS animation ("item-over-head" in
 * fightCard.css): a CSS animation is the browser changing a style (here how high it sits and
 * how see-through it is) smoothly over a set time, so no timer is needed here. Its time and how
 * far it rises are handed to the CSS as variables (--item-time, --item-delay, --item-rise).
 */
import type { CSSProperties } from 'react'
import type { ItemId } from '../../../items/items'
import { useFightTime } from '../../settings/settings'
import { itemArt } from '../../art/art'
import { itemOverHeadTiming } from './itemOverHead'

export const ItemOverHead = ({ item }: { item: ItemId }) => {
  const { delayMs, durationMs, risePercent } = itemOverHeadTiming(useFightTime(), prefersReducedMotion())
  const style = { '--item-time': `${durationMs}ms`, '--item-delay': `${delayMs}ms`, '--item-rise': `-${risePercent}%` } as CSSProperties
  // aria-hidden: the card's title already says what was used ("Mira uses a potion").
  return <img className="item-over-head" data-testid="item-over-head" src={itemArt(item)} alt="" aria-hidden="true" style={style} />
}

/** True when the computer asks for less motion (the "reduce motion" setting), like the fight card's other effects check. */
const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
