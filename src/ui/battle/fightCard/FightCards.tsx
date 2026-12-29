/**
 * Which card covers the battle board right now (part of BattleBoard.tsx): a fight
 * scene playing, a quick-time card waiting on its game (casting, aiming, strike),
 * or the parry arrow game. Only one shows at a time.
 */
import type { Battle } from '../../../battle/battleState'
import type { FightScene } from '../../../battle/scenes/scenes'
import type { BattleControls } from '../controls/useBattleControls'
import { AimCard } from '../minigames/aim/AimCard'
import { CastCard } from '../minigames/spell/CastCard'
import { StrikeCard } from '../minigames/strike/StrikeCard'
import { ParryCard, SceneCard } from './FightCard'
import { parryKey } from './fightCardLook'

/**
 * The fight card over the board: first each new attack plays in turn, then a parry
 * that's waiting gets its card. While a card is up it covers the board, so nothing
 * else can be clicked.
 */
export const FightCards = ({ battle, scene, controls }: { battle: Battle; scene: FightScene | null; controls: BattleControls }) => {
  if (scene) return <SceneCard key={scene.id} battle={battle} scene={scene} controls={controls} />
  // A spell waiting on the casting game (see CastCard.tsx).
  if (controls.casting) return <CastCard battle={battle} cast={controls.casting} controls={controls} />
  // A ranged attack waiting on the aiming game (see AimCard.tsx).
  if (controls.shot) return <AimCard battle={battle} shot={controls.shot} controls={controls} />
  // A melee attack waiting on the strike game (see StrikeCard.tsx).
  if (controls.strike) return <StrikeCard battle={battle} pending={controls.strike} controls={controls} />
  // The key gives each new parry a fresh card (a fresh jump, fresh presses and a fresh clock):
  // when a component's key changes, React throws the old one away and starts a new one.
  if (battle.parry) return <ParryCard key={parryKey(battle)} battle={battle} parry={battle.parry} controls={controls} />
  return null
}
