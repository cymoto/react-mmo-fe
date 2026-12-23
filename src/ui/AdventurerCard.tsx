import type { KeyboardEvent, ReactNode } from 'react'
import type { Adventurer } from '../heroes/adventurers'
import { DEITIES } from '../heroes/deities'
import { SPELLS } from '../battle/spells'
import { gearInfo, type GearId } from '../gear/gear'
import { maxDivinity, maxHp, maxMp, STAT_INFO, STAT_NAMES } from '../heroes/stats'
import { gearArt } from './art'
import { HeroPortrait } from './HeroPortrait'
import { classNames } from './classNames'

/**
 * One adventurer as a card: their portrait, name, level, HP/MP/Divinity and the six stats.
 * `children` is whatever goes at the bottom, like a Hire or Dismiss button,
 * so the inn and the roster can share this card.
 * `showGearArt` puts pictures of their weapon and armor next to their name
 * (the inn's roster and the barracks use it; recruits don't, since they have no gear).
 * `onClick` makes the whole card a button (the barracks uses it to open an adventurer).
 */
export function AdventurerCard({
  adventurer,
  showGearArt = false,
  onClick,
  children,
}: {
  adventurer: Adventurer
  showGearArt?: boolean
  onClick?: () => void
  children?: ReactNode
}) {
  return (
    <li className={classNames('adventurer-card', onClick && 'adventurer-card-clickable')} {...clickableProps(onClick)}>
      <div className="adventurer-head">
        <HeroPortrait armor={adventurer.gear.armor} name={adventurer.name} />
        <div className="adventurer-name">
          <h3>{adventurer.name}</h3>
          <span className="adventurer-level">Level {adventurer.level}</span>
        </div>
        {showGearArt && <GearPictures adventurer={adventurer} />}
      </div>
      <Pools adventurer={adventurer} />
      <StatGrid adventurer={adventurer} />
      <GearAndDeity adventurer={adventurer} />
      <UnspentPoints adventurer={adventurer} />
      {children && <div className="adventurer-actions">{children}</div>}
    </li>
  )
}

/**
 * What makes a card act like a button when it has an onClick: it can be
 * tabbed to, and Enter or Space opens it, like a real button.
 */
function clickableProps(onClick?: () => void) {
  if (!onClick) return {}
  return {
    role: 'button',
    tabIndex: 0,
    onClick,
    onKeyDown: (event: KeyboardEvent<HTMLLIElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onClick()
      }
    },
  }
}

/** HP, MP and Divinity, worked out from the stats. */
function Pools({ adventurer }: { adventurer: Adventurer }) {
  const { stats, level } = adventurer
  return (
    <dl className="pools">
      <Pool label="HP" value={maxHp(stats, level)} />
      <Pool label="MP" value={maxMp(stats)} />
      <Pool label="Divinity" value={maxDivinity(stats)} />
    </dl>
  )
}

function Pool({ label, value }: { label: string; value: number }) {
  return (
    <div className="pool">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

/** The six stats in a small grid. Hovering a stat shows what it does. */
function StatGrid({ adventurer }: { adventurer: Adventurer }) {
  return (
    <dl className="stat-grid">
      {STAT_NAMES.map((name) => (
        <div key={name} className="stat" title={`${STAT_INFO[name].label}: ${STAT_INFO[name].does}`}>
          <dt>{STAT_INFO[name].short}</dt>
          <dd>{adventurer.stats[name]}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Their armor as the figure in the middle, the weapon tucked against its right side and the
 * secondary weapon (if any) against its left, so all three fit in the card. An empty slot is
 * an empty box. Hovering shows the item's name.
 */
function GearPictures({ adventurer }: { adventurer: Adventurer }) {
  return (
    <div className="gear-pictures">
      {adventurer.gear.secondary && <GearPicture slot="Secondary" item={adventurer.gear.secondary} side="left" />}
      <GearPicture slot="Armor" item={adventurer.gear.armor} />
      <GearPicture slot="Weapon" item={adventurer.gear.weapon} side="right" />
    </div>
  )
}

/** One picture. `side` marks a weapon beside the figure, which overlaps the figure's edge a little. */
function GearPicture({ slot, item, side }: { slot: string; item: GearId | null; side?: 'left' | 'right' }) {
  const label = `${slot}: ${nameOrNone(item)}`
  const className = side ? `gear-art gear-art-beside gear-art-${side}` : 'gear-art'
  if (!item) return <span className={`${className} gear-art-empty`} title={label} aria-label={label} />
  return <img className={className} src={gearArt(item)} alt={label} title={label} />
}

/** Skill and attribute points waiting to be spent. Shown only when there are some. */
function UnspentPoints({ adventurer }: { adventurer: Adventurer }) {
  if (adventurer.skillPoints === 0 && adventurer.attributePoints === 0) return null
  return (
    <p className="adventurer-points">
      {adventurer.skillPoints} skill points, {adventurer.attributePoints} attribute points to spend
    </p>
  )
}

/** What they're wearing, who they follow and what they've learned. Hidden until there's something to show (new recruits have none). */
function GearAndDeity({ adventurer }: { adventurer: Adventurer }) {
  const { weapon, armor } = adventurer.gear
  if (!weapon && !armor && !adventurer.deity && adventurer.spells.length === 0) return null
  return (
    <p className="adventurer-gear">
      Weapon: {nameOrNone(weapon)} · Armor: {nameOrNone(armor)}
      {adventurer.gear.secondary && <> · Secondary: {gearInfo(adventurer.gear.secondary).name}</>}
      <br />
      Deity: {adventurer.deity ? DEITIES[adventurer.deity].name : 'none'}
      {adventurer.spells.length > 0 && (
        <>
          <br />
          Spells: {adventurer.spells.map((spell) => SPELLS[spell].name).join(', ')}
        </>
      )}
    </p>
  )
}

/** An item's name, or "none" for an empty slot. */
function nameOrNone(item: GearId | null): string {
  return item ? gearInfo(item).name : 'none'
}
