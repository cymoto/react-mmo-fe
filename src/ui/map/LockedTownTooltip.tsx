/**
 * The tooltip a locked town on the map shows (n: "hovering over locked village shows tooltip
 * saying how to unlock it"), like "Locked. Win the quest 'the stolen bell' on the Quest board to unlock it".
 * The text comes from the rules (lockedTownTooltip in map/townUnlocks.ts).
 *
 * With a mouse it shows while the pointer is over the town. On a phone there's no hover,
 * so a tap on the town shows it, and a tap anywhere else (or on the town again) hides it.
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { classNames } from '../shared/classNames'
import type { MapPoint } from './mapPlacement'
import { tooltipSides } from './mapPlacement'

/** What the town's outer box needs to show and hide its tooltip: a ref and three pointer handlers. */
export interface TooltipAnchor {
  /** True while the tooltip is showing. */
  shown: boolean
  /** Put on the town's outer box, so a tap inside it doesn't count as a tap elsewhere. */
  anchorRef: RefObject<HTMLDivElement | null>
  /** Spread onto the town's outer box ({...anchorProps}). */
  anchorProps: {
    onPointerEnter: (event: ReactPointerEvent) => void
    onPointerLeave: (event: ReactPointerEvent) => void
    onPointerDown: (event: ReactPointerEvent) => void
  }
}

/** True for a mouse (or trackpad) pointer, false for a finger or a pen, which can't hover. */
const isMouse = (event: ReactPointerEvent): boolean => event.pointerType === 'mouse'

/**
 * Shows a tooltip on hover with a mouse, and on a tap with a finger. While it's showing, a
 * "pointerdown" anywhere outside the anchor hides it. useEffect adds that listener to the whole
 * page only while the tooltip is up, and its returned function takes it off again.
 */
export const useHoverOrTapTooltip = (): TooltipAnchor => {
  const [shown, setShown] = useState(false)
  // useRef holds the town's outer box (the real page element) once React has drawn it.
  const anchorRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!shown) return
    const hideOnTapElsewhere = (event: PointerEvent) => {
      const tappedInside = event.target instanceof Node && anchorRef.current?.contains(event.target)
      if (!tappedInside) setShown(false)
    }
    document.addEventListener('pointerdown', hideOnTapElsewhere)
    return () => document.removeEventListener('pointerdown', hideOnTapElsewhere)
  }, [shown])

  const anchorProps = {
    onPointerEnter: (event: ReactPointerEvent) => {
      if (isMouse(event)) setShown(true)
    },
    onPointerLeave: (event: ReactPointerEvent) => {
      if (isMouse(event)) setShown(false)
    },
    // A tap on the town flips it: the first tap shows it, a second one hides it.
    onPointerDown: (event: ReactPointerEvent) => {
      if (!isMouse(event)) setShown((was) => !was)
    },
  }
  return { shown, anchorRef, anchorProps }
}

/**
 * The tooltip box itself, drawn inside the town's outer box. It opens towards the middle of
 * the map (see tooltipSides), so the map's edge doesn't cut it off.
 */
export const LockedTownTooltip = ({ text, spot }: { text: string; spot: MapPoint }) => {
  const { below, toTheRight } = tooltipSides(spot)
  return (
    // role="tooltip" tells screen readers what this box is. data-testid is a name for the smoke tests.
    <span
      role="tooltip"
      className={classNames('locked-town-tooltip', below ? 'tooltip-below' : 'tooltip-above', toTheRight ? 'tooltip-right' : 'tooltip-left')}
      data-testid="locked-town-tooltip"
    >
      {text}
    </span>
  )
}
