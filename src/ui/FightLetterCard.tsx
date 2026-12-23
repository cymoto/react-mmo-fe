/**
 * A letter about a fight in the Mail (an ambushed convoy, or a village under
 * attack; see src/map/fights.ts): what happened, what's at stake, and a
 * Fight button that starts the battle. The Mail screen then shows the battle.
 */
import { LOCAL_PLAYER } from '../core/actions'
import type { FightLetter } from '../mail/fightLetters'
import { fightInBattle, findFight, type Fight } from '../map/fights'
import { RESOURCE_KINDS } from '../map/resources'
import { findVillage } from '../map/worldMap'
import { fightButtonText } from './fightText'
import { ResourceAmounts } from './map/ResourceIcon'
import { TroopCountIcons } from './TroopPicture'
import type { Game } from './useGame'

export function FightLetterCard({ letter, game }: { letter: FightLetter; game: Game }) {
  const { state, send } = game
  const fight = findFight(state.fights, letter.fight)
  // A letter whose fight is gone would be cleared by the rules; draw nothing just in case.
  if (!fight) return null
  // Only one fight's battle runs at a time, so another fight's battle greys this one out.
  const blocked = !fight.battle && fightInBattle(state.fights) !== undefined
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
      <button type="button" className="buy-button" onClick={fightIt} disabled={blocked}>
        {fightButtonText(fight, state.fights)}
      </button>
    </li>
  )
}

/** What's lost if the fight is lost: the convoy's load for an ambush, the village's stores for a defense. */
function Stakes({ fight, game }: { fight: Fight; game: Game }) {
  const { map } = game.state
  if (fight.kind === 'ambush') {
    const convoy = map.convoys.find((each) => each.id === fight.convoy)
    const carried = convoy ? RESOURCE_KINDS.filter((kind) => convoy.load[kind] > 0) : []
    return (
      <p className="shop-detail">
        The convoy is stopped on the road until you fight. Lose, and raiders take its load:{' '}
        {convoy && <ResourceAmounts kinds={carried} amounts={(kind) => convoy.load[kind]} />}
      </p>
    )
  }
  const village = findVillage(map, fight.village)
  return (
    <p className="shop-detail">
      Troops at home join the fight too. Lose, and raiders take everything {village?.name ?? 'the village'} has stored:{' '}
      {village && <ResourceAmounts kinds={RESOURCE_KINDS} amounts={(kind) => Math.floor(village.stored[kind])} />}
    </p>
  )
}
