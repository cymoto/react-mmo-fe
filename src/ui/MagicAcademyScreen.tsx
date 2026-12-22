import { formatCoins } from '../economy/coins'
import { spellsOfSchool } from '../gear/storeSections'
import { SpellForSale } from './SpellForSale'
import type { Game } from './useGame'

/** The magic academy: teach spells to adventurers. (Miracles are taught at the temple.) */
export function MagicAcademyScreen({ game }: { game: Game }) {
  return (
    <section className="panel" aria-labelledby="academy-title">
      <h2 id="academy-title">Magic Academy</h2>
      <p className="income">
        You have <strong>{formatCoins(game.state.copper)}</strong>
      </p>
      <p className="shop-detail">Spells need Intelligence to learn and Agility to cast, and armor takes Agility away.</p>
      <ul className="shop-list">
        {spellsOfSchool('spell').map((spell) => (
          <SpellForSale key={spell} spell={spell} game={game} />
        ))}
      </ul>
    </section>
  )
}
