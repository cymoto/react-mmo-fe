import type { KeyboardEvent, ReactNode } from 'react'
import type { Adventurer } from '../../heroes/adventurers'
import { DEITIES } from '../../heroes/deities'
import { SPELLS } from '../../battle/magic/spells'
import { gearInfo, heroMaxHp, type GearId } from '../../gear/gear'
import { amuletName, amuletStatBonus, statsWithAmulet, wornAmulet } from '../../gear/amulets'
import { uniqueGearLines } from '../../uniqueHeroes/uniqueGear'
import { adventurerLayers } from '../../sprites/unitSprites'
import { SpriteFigure } from '../battle/units/SpriteFigure'
import { maxDivinity, maxMp, STAT_INFO, STAT_NAMES } from '../../heroes/stats'
import { HeroPortrait } from './HeroPortrait'
import { PlayerHeroTag } from './PlayerHeroTag'
import { classNames } from './classNames'

/**
 * One adventurer as a card: their portrait, name, level, HP/MP/Divinity and the six stats
 * (with their amulet's points shown beside each stat and counted in HP, MP and Divinity).
 * `children` is whatever goes at the bottom, like a Hire or Dismiss button,
 * so the inn and the roster can share this card.
 * `showGearArt` puts the hero standing in their weapon and armor next to their name
 * (the inn's roster and the barracks use it; recruits don't, since they have no gear yet).
 * `onClick` makes the whole card a button (the barracks uses it to open an adventurer).
 * `isYou` puts a small "You" tag by the name, for your own character.
 * `nameTag` is any other small tag to put by the name, like "Scouting" (see expeditions/ScoutingMark.tsx).
 */
export const AdventurerCard = ({
  adventurer,
  showGearArt = false,
  isYou = false,
  nameTag,
  onClick,
  children,
}: {
  adventurer: Adventurer
  showGearArt?: boolean
  isYou?: boolean
  nameTag?: ReactNode
  onClick?: () => void
  children?: ReactNode
}) => {
  return (
    <li className={classNames('adventurer-card', onClick && 'adventurer-card-clickable')} {...clickableProps(onClick)}>
      <div className="adventurer-head">
        <HeroPortrait adventurer={adventurer} />
        <div className="adventurer-name">
          <h3>
            {adventurer.name}
            {isYou && <PlayerHeroTag />}
            {nameTag}
          </h3>
          <span className="adventurer-level">Level {adventurer.level}</span>
        </div>
        {showGearArt && <HeroInGear adventurer={adventurer} />}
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
const clickableProps = (onClick?: () => void) => {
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

/** HP, MP and Divinity, worked out from the stats (with the amulet's points added). */
const Pools = ({ adventurer }: { adventurer: Adventurer }) => {
  const stats = statsWithAmulet(adventurer)
  return (
    <dl className="pools">
      <Pool label="HP" value={heroMaxHp(adventurer)} />
      <Pool label="MP" value={maxMp(stats)} />
      <Pool label="Divinity" value={maxDivinity(stats)} />
    </dl>
  )
}

const Pool = ({ label, value }: { label: string; value: number }) => {
  return (
    <div className="pool">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

/**
 * The six stats in a small grid. Hovering a stat shows what it does.
 * Points from their amulet show after the stat in teal, like "3 +2".
 */
const StatGrid = ({ adventurer }: { adventurer: Adventurer }) => {
  const fromAmulet = amuletStatBonus(adventurer)
  return (
    <dl className="stat-grid">
      {STAT_NAMES.map((name) => (
        <div key={name} className="stat" title={`${STAT_INFO[name].label}: ${STAT_INFO[name].does}`}>
          <dt>{STAT_INFO[name].short}</dt>
          <dd>
            {adventurer.stats[name]}
            {(fromAmulet[name] ?? 0) > 0 && <span className="stat-bonus" title="From their amulet"> +{fromAmulet[name]}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * The hero standing in their gear: their own sprite (face, hair, armor with no helmet, and
 * weapon in hand), the same figure as on the battle board, playing its idle loop.
 * Hovering it names the weapon and armor.
 */
const HeroInGear = ({ adventurer }: { adventurer: Adventurer }) => {
  const label = `Weapon: ${nameOrNone(adventurer.gear.weapon)}, armor: ${nameOrNone(adventurer.gear.armor)}`
  return (
    <span className="hero-figure" role="img" aria-label={label} title={label}>
      <SpriteFigure layers={adventurerLayers(adventurer)} row="idle" />
    </span>
  )
}

/** Skill and attribute points waiting to be spent. Shown only when there are some. */
const UnspentPoints = ({ adventurer }: { adventurer: Adventurer }) => {
  if (adventurer.skillPoints === 0 && adventurer.attributePoints === 0) return null
  return (
    <p className="adventurer-points">
      {adventurer.skillPoints} skill points, {adventurer.attributePoints} attribute points to spend
    </p>
  )
}

/** What they're wearing, who they follow and what they've learned. Hidden until there's something to show (new recruits have none). */
const GearAndDeity = ({ adventurer }: { adventurer: Adventurer }) => {
  const { weapon, armor } = adventurer.gear
  const amulet = wornAmulet(adventurer)
  // A unique hero (like Noelani) wears their own gear, named here instead of the empty slots.
  const unique = uniqueGearLines(adventurer)
  if (!unique && !weapon && !armor && !amulet && !adventurer.deity && adventurer.spells.length === 0) return null
  return (
    <p className="adventurer-gear">
      Weapon: {unique?.weapon.name ?? nameOrNone(weapon)} · Armor: {unique?.armor.name ?? nameOrNone(armor)} · Amulet: {amulet ? amuletName(amulet.tier) : 'none'}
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
const nameOrNone = (item: GearId | null): string => {
  return item ? gearInfo(item).name : 'none'
}
