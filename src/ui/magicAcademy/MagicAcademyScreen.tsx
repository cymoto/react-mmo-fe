import { SpellTree } from '../shared/spellTree/SpellTree'
import type { Game } from '../useGame'
import { WalletLine } from '../shared/money/WalletLine'

/**
 * The magic academy: unlock spells with magic crystals along the fire, lightning and ice
 * paths, then teach them to adventurers. (Miracles are unlocked and taught at the temple.)
 */
export const MagicAcademyScreen = ({ game }: { game: Game }) => {
  return (
    <section className="panel" aria-labelledby="academy-title">
      <h2 id="academy-title">Magic Academy</h2>
      <WalletLine copper={game.state.copper} />
      <p className="shop-detail">Spells need Intelligence to learn and Agility to cast, and armor takes Agility away.</p>
      <SpellTree school="spell" game={game} />
    </section>
  )
}
