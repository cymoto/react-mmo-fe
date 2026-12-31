/**
 * Penelope's Bodyguard chain on the battle board (n): a glowing teal chain from her to the ally she guards,
 * gently pulsing, following the two of them as they're drawn (walking, or the enemy turn playing back).
 * When the guard breaks (one of them walks off or falls, or a new turn starts) its links snap apart and fade.
 *
 * It's an SVG over the whole board, measured in tiles like PathArrow.tsx; where each link goes is worked out
 * in guardChain.ts, and the colour is the config's `bodyguard.chainColor` (src/config/uniqueHeroes.ts).
 * The look (pulse, glow, snap) is the "Bodyguard chain" block in board.css.
 */
import { useEffect, useRef, useState } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'
import { guardPairs } from '../../../uniqueHeroes/combat/guardLinks'
import { bodyguardOf } from '../../../uniqueHeroes/combat/bodyguard'
import type { BattleControls } from '../controls/useBattleControls'
import { chainLinks, pairKey, type ChainLink } from './guardChain'
import { unitAsPlayedBack } from './playback'
import type { Playback } from './usePlayback'

/** How long a broken chain takes to snap apart and fade, in milliseconds (keep it in step with board.css's chain-snap). */
const SNAP_MS = 700

/** The teal used when a guard's config gives no colour (it always does; this is only a fallback). */
const FALLBACK_COLOR = '#2dd4bf'

/** One chain as drawn: which pair it is, where each end stands now, and its colour. */
interface DrawnChain {
  key: string
  from: Tile
  to: Tile
  color: string
}

export const GuardChains = ({ battle, controls, playback }: { battle: Battle; controls: BattleControls; playback: Playback }) => {
  const { cols, rows } = battle.map
  /** Where a unit is drawn right now: along its walk while it walks, or where the enemy playback has got to. */
  const drawnAt = (unit: BattleUnit) => controls.drawnTile(unitAsPlayedBack(battle, playback.shown, playback.walk, unit))
  const chains: DrawnChain[] = guardPairs(battle).map(({ guard, ally }) => ({
    key: pairKey(guard.id, ally.id),
    from: drawnAt(guard),
    to: drawnAt(ally),
    color: bodyguardOf(guard)?.chainColor ?? FALLBACK_COLOR,
  }))
  const snapping = useSnappingChains(chains)
  if (chains.length === 0 && snapping.length === 0) return null
  return (
    <svg className="arrow-layer guard-chain-layer" data-testid="guard-chains" viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      <defs>
        {/* A soft glow round each link: a blurred copy drawn under the link itself. */}
        <filter id="guard-chain-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={0.04} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {chains.map((chain) => (
        <Chain key={chain.key} chain={chain} snapped={false} />
      ))}
      {snapping.map((chain) => (
        <Chain key={`snap-${chain.key}`} chain={chain} snapped />
      ))}
    </svg>
  )
}

/** One chain: its links, split in two halves so a snapped chain can fall apart toward each end. */
const Chain = ({ chain, snapped }: { chain: DrawnChain; snapped: boolean }) => {
  const links = chainLinks(chain.from, chain.to)
  const half = Math.ceil(links.length / 2)
  return (
    <g className={snapped ? 'guard-chain guard-chain-snapped' : 'guard-chain'} stroke={chain.color} filter="url(#guard-chain-glow)">
      <g className="guard-chain-half guard-chain-near">{links.slice(0, half).map(linkShape)}</g>
      <g className="guard-chain-half guard-chain-far">{links.slice(half).map(linkShape)}</g>
    </g>
  )
}

/** One oval link, turned along the chain: a ring seen face-on, or a thin bar seen side-on. */
const linkShape = (link: ChainLink, index: number) => {
  return (
    <ellipse
      key={index}
      cx={link.x}
      cy={link.y}
      rx={0.075}
      ry={link.sideOn ? 0.018 : 0.045}
      fill="none"
      strokeWidth={0.028}
      transform={`rotate(${link.angle} ${link.x} ${link.y})`}
    />
  )
}

/**
 * The chains that just broke, for SNAP_MS each, drawn where they last were. It remembers the chains of
 * the last draw (in a ref, a box React keeps between draws without drawing again), and when one of them
 * is gone from the new list, it snaps. A timer is fine here: this is only the screen, not the rules.
 */
const useSnappingChains = (chains: DrawnChain[]): DrawnChain[] => {
  const [snapping, setSnapping] = useState<DrawnChain[]>([])
  const drawnBefore = useRef<DrawnChain[]>(chains)
  const keys = chains.map((chain) => chain.key).join(',')
  useEffect(() => {
    const broken = drawnBefore.current.filter((old) => !chains.some((chain) => chain.key === old.key))
    if (broken.length === 0) return
    setSnapping((now) => [...now, ...broken])
    // Not cleared when the chains change again, so every snap always finishes and goes away.
    setTimeout(() => setSnapping((now) => now.filter((chain) => !broken.includes(chain))), SNAP_MS)
    // Only a change in which chains there are matters here; their positions are kept by the effect below.
  }, [keys])
  // After every draw: remember where each chain was, for the next one.
  useEffect(() => {
    drawnBefore.current = chains
  })
  return snapping
}
