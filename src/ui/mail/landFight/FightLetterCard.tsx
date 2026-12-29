/**
 * A letter about a fight in the Mail (an ambushed convoy, or a village under
 * attack; see src/map/raids/fights.ts): what happened, what's at stake, and a
 * Fight button that starts the battle. The Mail screen then shows the battle.
 */
import { LOCAL_PLAYER } from '../../../core/actions'
import type { FightLetter } from '../../../mail/fightLetters'
import { findFight, type Fight } from '../../../map/raids/fights'
import { findVillage } from '../../../map/worldMap'
import { fightButtonText, isWaitingForAnotherBattle } from './fightText'
import { CarriedAmounts, StoredAmounts } from '../../map/HeldAmounts'
import { TroopCountIcons } from '../../shared/TroopPicture'
import type { Game } from '../../useGame'

export const FightLetterCard = ({ letter, game }: { letter: FightLetter; game: Game }) => {
  const { state, send } = game
  const fight = findFight(state.fights, letter.fight)
  // A letter whose fight is gone would be cleared by the rules; draw nothing just in case.
  if (!fight) return null
  // startFight starts the battle; for a battle already started, the Mail screen shows it anyway.
  const fightIt = () => send({ type: 'startFight', fight: fight.id, player: LOCAL_PLAYER })
  return (
    <li className="shop-card">
      <div>
        <h3 className="under-attack">{letter.title}</h3>
        <p className="shop-detail">
          Your troops: <TroopCountIcons counts={fight.troops} />
        </p>
        <Stakes fight={fight} game={game} />
      </div>
      {/* Only one fight's battle runs at a time, so another fight's battle greys this one out. */}
      <button type="button" className="buy-button" onClick={fightIt} disabled={isWaitingForAnotherBattle(fight, state.fights)}>
        {fightButtonText(fight, state.fights)}
      </button>
    </li>
  )
}

/** What's lost if the fight is lost: the convoy's load for an ambush, the village's stores for a defense. */
const Stakes = ({ fight, game }: { fight: Fight; game: Game }) => {
  return fight.kind === 'ambush' ? <AmbushStakes fight={fight} game={game} /> : <DefenseStakes fight={fight} game={game} />
}

/** An ambush: the convoy waits on the road, and losing gives its load to the raiders. */
const AmbushStakes = ({ fight, game }: { fight: Fight; game: Game }) => {
  const convoy = game.state.map.convoys.find((each) => each.id === fight.convoy)
  return (
    <p className="shop-detail">
      The convoy is stopped on the road until you fight. Lose, and raiders take its load:{' '}
      {convoy && <CarriedAmounts load={convoy.load} />}
    </p>
  )
}

/** A village under attack: its troops at home join in, and losing empties its stores. */
const DefenseStakes = ({ fight, game }: { fight: Fight; game: Game }) => {
  const village = findVillage(game.state.map, fight.village)
  return (
    <p className="shop-detail">
      Troops at home join the fight too. Lose, and raiders take everything {village?.name ?? 'the village'} has stored:{' '}
      {village && <StoredAmounts stored={village.stored} />}
    </p>
  )
}
