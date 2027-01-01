/**
 * The Unique heroes preview's second part: the picked hero's numbers. Her starting stats, her gear
 * at every level with its upgrade price, and her abilities in plain words, all read from
 * src/config/uniqueHeroes.ts (the words come from uniqueHeroPreview.ts).
 */
import { UNIQUE_HEROES, type UniqueHeroId } from '../../../config/uniqueHeroes'
import { formatMoney } from '../../../economy/money'
import { maxHp, STAT_INFO, STAT_NAMES } from '../../../heroes/stats'
import { abilityLines, gearLevelRows } from './uniqueHeroPreview'

/** Her starting stats, her gear at each level, and what her kit does (pistols and Dash, or punch, flying and Fae talents). */
export const UniqueHeroNumbers = ({ heroId }: { heroId: UniqueHeroId }) => {
  const hero = UNIQUE_HEROES[heroId]
  return (
    <>
      <div className="shop-card anim-card">
        <h4>Starting stats (level 1)</h4>
        <ul className="unique-preview-list">
          {STAT_NAMES.map((name) => (
            <li key={name}>
              {STAT_INFO[name].label} {hero.stats[name]}
            </li>
          ))}
          <li>HP {maxHp(hero.stats, 1)}</li>
        </ul>
      </div>
      <div className="shop-card anim-card">
        <h4>Gear levels</h4>
        <table className="unique-preview-table">
          <thead>
            <tr>
              <th>Level</th>
              <th>Price</th>
              <th>Weapon</th>
              <th>Outfit</th>
            </tr>
          </thead>
          <tbody>
            {gearLevelRows(heroId).map((row) => (
              <tr key={row.level}>
                <td>{row.level}</td>
                <td>{row.price === 0 ? 'Starts with it' : formatMoney(row.price)}</td>
                <td>
                  {row.weapon.name}: {row.weapon.detail}
                </td>
                <td>
                  {row.armor.name}: {row.armor.detail}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="shop-card anim-card">
        <h4>Abilities</h4>
        {abilityLines(heroId).map((line) => (
          <p key={line} className="unique-preview-line">
            {line}
          </p>
        ))}
      </div>
    </>
  )
}
