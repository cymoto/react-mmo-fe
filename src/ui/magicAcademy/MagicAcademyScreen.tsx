import { spellsOfSchool } from '../../gear/storeSections'
import { SpellForSale } from '../shared/SpellForSale'
import type { Game } from '../useGame'
import { WalletLine } from '../shared/WalletLine'

/** The magic academy: teach spells to adventurers. (Miracles are taught at the temple.) */
export const MagicAcademyScreen = ({ game }: { game: Game }) => {
  return (
    <section className="panel" aria-labelledby="academy-title">
      <h2 id="academy-title">Magic Academy</h2>
      <WalletLine copper={game.state.copper} />
      <p className="shop-detail">Spells need Intelligence to learn and Agility to cast, and armor takes Agility away.</p>
      <ul className="shop-list">
        {spellsOfSchool('spell').map((spell) => (
          <SpellForSale key={spell} spell={spell} game={game} />
        ))}
      </ul>
    </section>
  )
}
