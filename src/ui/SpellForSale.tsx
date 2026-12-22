/**
 * One spell or miracle in a store: its picture, what it does and needs, its
 * price, and a "Teach" button per adventurer. A spell is learned by one
 * adventurer at a time, so each adventurer gets their own button.
 * The magic academy sells spells this way, and the temple sells miracles.
 */
import { BARRIER_BLOCK, BARRIER_TURNS } from '../config/miracles'
import { LOCAL_PLAYER } from '../core/actions'
import type { Adventurer } from '../heroes/adventurers'
import { SPELLS, type SpellId } from '../battle/spells'
import { formatCoins } from '../economy/coins'
import { canLearn, spellPrice } from '../heroes/spellbook'
import { STAT_INFO, type StatName } from '../heroes/stats'
import { spellArt } from './art'
import type { Game } from './useGame'

export function SpellForSale({ spell, game }: { spell: SpellId; game: Game }) {
  const info = SPELLS[spell]
  return (
    <li className="shop-card">
      <div className="item-details">
        <img className="spell-art item-art" src={spellArt(spell)} alt="" />
        <div>
          <h3>{info.name}</h3>
          <p className="shop-detail">{describeSpell(spell)}</p>
          <p className="shop-detail">
            Price: <strong>{formatCoins(spellPrice(spell))}</strong>
          </p>
        </div>
      </div>
      <TeachButtons spell={spell} game={game} />
    </li>
  )
}

/** "Spell · 3 MP · hits one enemy up to 3 away · learn with Intelligence 3, cast with Agility 3". */
function describeSpell(spell: SpellId): string {
  const info = SPELLS[spell]
  const school = info.school === 'spell' ? 'Spell' : 'Miracle'
  const cost = `${info.cost} ${info.pays === 'mp' ? 'MP' : 'Divinity'}`
  const cast = info.castAgility > 0 ? `, cast with Agility ${info.castAgility}` : ''
  return `${school} · ${cost} · ${describeReach(spell)} · learn with ${describeStatNeeds(info.learnNeeds)}${cast}`
}

/** What the spell hits, in a few words. */
function describeReach(spell: SpellId): string {
  const { targets, range, effect } = SPELLS[spell]
  if (targets === 'area') return `hits every enemy in a 3 x 3 area up to ${range} away`
  if (targets === 'line') return `shoots ${range} tiles in a straight line and hits the first one in the way`
  if (effect === 'barrier') return `shields someone up to ${range} away: they take ${BARRIER_BLOCK} less damage from each hit for ${BARRIER_TURNS} turns`
  if (targets === 'ally') return `heals someone up to ${range} away`
  return `hits one enemy up to ${range} away`
}

/** "Intelligence 3", or "Faith 3". */
function describeStatNeeds(needs: Partial<Record<StatName, number>>): string {
  const list = Object.entries(needs) as [StatName, number][]
  return list.map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`).join(', ')
}

/** One button per adventurer. Greyed out when they already know it, their stats are too low, or you can't pay. */
function TeachButtons({ spell, game }: { spell: SpellId; game: Game }) {
  const { state } = game
  if (state.adventurers.length === 0) return <p className="shop-detail">Hire someone at the inn first.</p>
  return (
    <div className="button-column">
      {state.adventurers.map((adventurer) => (
        <TeachButton key={adventurer.id} spell={spell} adventurer={adventurer} game={game} />
      ))}
    </div>
  )
}

function TeachButton({ spell, adventurer, game }: { spell: SpellId; adventurer: Adventurer; game: Game }) {
  const known = adventurer.spells.includes(spell)
  const affordable = game.state.copper >= spellPrice(spell)
  const learn = () => game.send({ type: 'learnSpell', adventurer: adventurer.id, spell, player: LOCAL_PLAYER })
  const why = known ? undefined : !canLearn(adventurer, spell) ? `${adventurer.name}'s stats are too low` : undefined
  return (
    <button
      type="button"
      className="small-button"
      onClick={learn}
      disabled={known || !canLearn(adventurer, spell) || !affordable}
      title={why}
    >
      {known ? `${adventurer.name} knows it` : `Teach ${adventurer.name}`}
    </button>
  )
}
