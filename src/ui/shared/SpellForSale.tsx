/**
 * One spell or miracle in a store: its picture, what it does and needs, its
 * price, and a "Teach" button per adventurer. A spell is learned by one
 * adventurer at a time, so each adventurer gets their own button.
 * The magic academy sells spells this way, and the temple sells miracles.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import type { Adventurer } from '../../heroes/adventurers'
import { SPELLS, type SpellId } from '../../battle/magic/spells'
import { describeCost, describeFocus, describeReach } from '../../battle/descriptions/spellText'
import { formatMoney } from '../../economy/money'
import { canLearn, spellPrice } from '../../heroes/spellbook'
import { describeStatNeeds } from '../../heroes/stats'
import { spellArt } from '../art/art'
import { lowerFirst } from './text/capitalize'
import type { Game } from '../useGame'

export const SpellForSale = ({ spell, game }: { spell: SpellId; game: Game }) => {
  const info = SPELLS[spell]
  return (
    <li className="shop-card">
      <div className="item-details">
        <img className="spell-art item-art" src={spellArt(spell)} alt="" />
        <div>
          <h3>{info.name}</h3>
          <p className="shop-detail">{describeSpell(spell)}</p>
          <p className="shop-detail">
            Price: <strong>{formatMoney(spellPrice(spell))}</strong>
          </p>
        </div>
      </div>
      <TeachButtons spell={spell} game={game} />
    </li>
  )
}

/**
 * "Spell · 3 MP · hits one enemy up to 3 away · full strength only with an Oak staff in hand (25% without) ·
 * learn with Intelligence 3, cast with Agility 3". The staff (or holy mace) part only shows for spells that hurt or heal.
 */
const describeSpell = (spell: SpellId): string => {
  const info = SPELLS[spell]
  const school = info.school === 'spell' ? 'Spell' : 'Miracle'
  const cast = info.castAgility > 0 ? `, cast with Agility ${info.castAgility}` : ''
  const focus = describeFocus(spell) ? ` · ${lowerFirst(describeFocus(spell))}` : ''
  return `${school} · ${describeCost(spell)} · ${lowerFirst(describeReach(spell))}${focus} · learn with ${describeStatNeeds(info.learnNeeds)}${cast}`
}

/** One button per adventurer. Greyed out when they already know it, their stats are too low, or you can't pay. */
const TeachButtons = ({ spell, game }: { spell: SpellId; game: Game }) => {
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

/** "Teach Bo" for one adventurer, or "Bo knows it". Hovering a greyed-out one says when their stats are too low. */
const TeachButton = ({ spell, adventurer, game }: { spell: SpellId; adventurer: Adventurer; game: Game }) => {
  const known = adventurer.spells.includes(spell)
  const statsTooLow = !canLearn(adventurer, spell)
  const affordable = game.state.copper >= spellPrice(spell)
  const learn = () => game.send({ type: 'learnSpell', adventurer: adventurer.id, spell, player: LOCAL_PLAYER })
  const why = !known && statsTooLow ? `${adventurer.name}'s stats are too low` : undefined
  return (
    <button type="button" className="small-button" onClick={learn} disabled={known || statsTooLow || !affordable} title={why}>
      {known ? `${adventurer.name} knows it` : `Teach ${adventurer.name}`}
    </button>
  )
}
