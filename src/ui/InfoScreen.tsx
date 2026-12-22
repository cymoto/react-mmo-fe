/**
 * The Info tab: every weapon, armor, spell, miracle and enemy kind, with its
 * picture and what it does. The text comes from src/info/encyclopedia.ts,
 * which reads the config files, so it always matches the game.
 */
import { enemyUnit } from '../battle/units'
import type { SpellId } from '../battle/spells'
import { infoSections, type InfoEntry, type InfoSection } from '../info/encyclopedia'
import type { GearId } from '../gear/gear'
import { gearArt, spellArt } from './art'
import { UnitSprite } from './battle/UnitSprite'

export function InfoScreen() {
  const sections = infoSections()
  return (
    <section className="panel" aria-labelledby="info-title">
      <h2 id="info-title">Info</h2>
      {/* Links that jump down the page to each section. */}
      <nav className="button-row info-jumps" aria-label="Sections">
        {sections.map((section) => (
          <a key={section.id} className="small-button" href={`#info-${section.id}`}>
            {section.title}
          </a>
        ))}
      </nav>
      {sections.map((section) => (
        <InfoSectionList key={section.id} section={section} />
      ))}
    </section>
  )
}

/** One section (like Weapons): its heading, which the jump links point at, and a card per entry. */
function InfoSectionList({ section }: { section: InfoSection }) {
  return (
    <>
      <h3 className="section-title" id={`info-${section.id}`}>
        {section.title}
      </h3>
      <ul className="shop-list">
        {section.entries.map((entry) => (
          <InfoCard key={entry.id} entry={entry} art={section.art} />
        ))}
      </ul>
    </>
  )
}

/** One entry: its picture, name, and a line for each fact about it. */
function InfoCard({ entry, art }: { entry: InfoEntry; art: InfoSection['art'] }) {
  return (
    <li className="shop-card info-card">
      <div className="item-details">
        <EntryPicture entry={entry} art={art} />
        <div>
          <h3>{entry.name}</h3>
          {entry.facts.map((fact) => (
            <p key={fact} className="shop-detail">
              {fact}
            </p>
          ))}
        </div>
      </div>
    </li>
  )
}

/** The entry's picture: the item or spell art, or the enemy's figure as it looks on the grid. */
function EntryPicture({ entry, art }: { entry: InfoEntry; art: InfoSection['art'] }) {
  if (art === 'gear') return <img className="gear-art item-art" src={gearArt(entry.id as GearId)} alt="" />
  if (art === 'spell') return <img className="spell-art item-art" src={spellArt(entry.id as SpellId)} alt="" />
  return (
    <div className="item-art info-enemy">
      <UnitSprite unit={enemyUnit(entry.id, entry.id, { x: 0, y: 0 })} partyIndex={0} />
    </div>
  )
}
