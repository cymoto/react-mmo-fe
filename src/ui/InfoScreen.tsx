/**
 * The Info tab: every weapon, armor, spell, miracle, garrison troop and enemy kind, with its
 * picture and what it does. The text comes from src/info/encyclopedia.ts,
 * which reads the config files, so it always matches the game.
 *
 * It has three pages, picked with the buttons at the top: the encyclopedia,
 * Animations (every sprite animation playing, see AnimationsPage.tsx), and the
 * Battle playground (a practice garrison battle set up by hand, see BattlePlayground.tsx).
 */
import { useState } from 'react'
import { enemyUnit } from '../battle/units'
import type { SpellId } from '../battle/spells'
import { infoSections, type InfoEntry, type InfoSection } from '../info/encyclopedia'
import type { GearId } from '../gear/gear'
import { AnimationsPage } from './AnimationsPage'
import { BattlePlayground } from './BattlePlayground'
import type { Game } from './useGame'
import { gearArt, spellArt } from './art'
import { UnitSprite } from './battle/UnitSprite'
import { TROOP_KINDS } from '../config/troops'
import { troopEntryId } from '../info/encyclopedia'
import { TroopPicture } from './TroopPicture'
import { classNames } from './classNames'

/** The pages the Info tab can show. */
const INFO_PAGES = ['Encyclopedia', 'Animations', 'Battle playground'] as const
type InfoPage = (typeof INFO_PAGES)[number]

/** `game` is only for the battle playground, whose practice battle uses the battle screen. */
export function InfoScreen({ game }: { game: Game }) {
  // Which page is open. useState keeps it while the tab is open; leaving the tab resets it.
  const [page, setPage] = useState<InfoPage>('Encyclopedia')
  return (
    <section className="panel" aria-labelledby="info-title">
      <h2 id="info-title">Info</h2>
      <InfoPagePicker current={page} onPick={setPage} />
      {page === 'Encyclopedia' && <EncyclopediaPage />}
      {page === 'Animations' && <AnimationsPage />}
      {page === 'Battle playground' && <BattlePlayground game={game} />}
    </section>
  )
}

/** The buttons that switch between the Info tab's pages. The open one is highlighted. */
function InfoPagePicker({ current, onPick }: { current: InfoPage; onPick: (page: InfoPage) => void }) {
  return (
    <nav className="tabs info-pages" aria-label="Info pages">
      {INFO_PAGES.map((name) => (
        <button key={name} type="button" className={classNames('tab', name === current && 'tab-active')} onClick={() => onPick(name)}>
          {name}
        </button>
      ))}
    </nav>
  )
}

/** Every weapon, armor, spell, miracle and enemy, with jump links to each section. */
function EncyclopediaPage() {
  const sections = infoSections()
  return (
    <>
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
    </>
  )
}

/** One section (like Weapons): its heading, which the jump links point at, and a card per entry. */
function InfoSectionList({ section }: { section: InfoSection }) {
  return (
    <>
      <h3 className="section-title" id={`info-${section.id}`}>
        {section.title}
      </h3>
      {section.intro && <p className="shop-detail">{section.intro}</p>}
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
  if (art === 'troop') return <TroopEntryPicture id={entry.id} />
  return (
    <div className="item-art info-enemy">
      <UnitSprite unit={enemyUnit(entry.id, entry.id, { x: 0, y: 0 })} partyIndex={0} />
    </div>
  )
}

/** A garrison troop standing in its gear, found from its entry's id (like "troop-guard"). */
function TroopEntryPicture({ id }: { id: string }) {
  const kind = TROOP_KINDS.find((each) => troopEntryId(each) === id)
  return kind ? <TroopPicture kind={kind} /> : null
}
