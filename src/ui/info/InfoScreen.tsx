/**
 * The Info tab: the attributes, every weapon, armor, spell, miracle, garrison troop, enemy kind,
 * boss and quest event, with its picture and what it does. The text comes from src/info/encyclopedia.ts,
 * which reads the config files, so it always matches the game.
 *
 * It has four pages, picked with the buttons at the top: the encyclopedia,
 * Animations (every sprite animation playing, see AnimationsPage.tsx), Hero looks
 * (every hair style in every color, by gender and skin tone, see HeroLooksPage.tsx), and the
 * Battle playground (a practice battle set up by hand, see BattlePlayground.tsx).
 */
import { useState } from 'react'
import { infoSections, type InfoSection } from '../../info/encyclopedia'
import { AnimationsPage } from './AnimationsPage'
import { HeroLooksPage } from './HeroLooksPage'
import { BattlePlayground } from './playground/BattlePlayground'
import type { Game } from '../useGame'
import { classNames } from '../shared/classNames'
import { InfoCard } from './InfoCard'
import { InfoGroups } from './InfoGroups'

/** The pages the Info tab can show. */
const INFO_PAGES = ['Encyclopedia', 'Animations', 'Hero looks', 'Battle playground'] as const
type InfoPage = (typeof INFO_PAGES)[number]

/** `game` is only for the battle playground, whose practice battle uses the battle screen. */
export const InfoScreen = ({ game }: { game: Game }) => {
  // Which page is open. useState keeps it while the tab is open; leaving the tab resets it.
  const [page, setPage] = useState<InfoPage>('Encyclopedia')
  return (
    <section className="panel" aria-labelledby="info-title">
      <h2 id="info-title">Info</h2>
      <InfoPagePicker current={page} onPick={setPage} />
      {page === 'Encyclopedia' && <EncyclopediaPage />}
      {page === 'Animations' && <AnimationsPage />}
      {page === 'Hero looks' && <HeroLooksPage />}
      {page === 'Battle playground' && <BattlePlayground game={game} />}
    </section>
  )
}

/** The buttons that switch between the Info tab's pages. The open one is highlighted. */
const InfoPagePicker = ({ current, onPick }: { current: InfoPage; onPick: (page: InfoPage) => void }) => {
  return (
    <nav className="tabs info-pages" aria-label="Info pages">
      {INFO_PAGES.map((name) => (
        <button key={name} type="button" className={classNames('tab', name === current && 'tab-active')} data-testid={`info-page-${name}`} onClick={() => onPick(name)}>
          {name}
        </button>
      ))}
    </nav>
  )
}

/** Every section of the encyclopedia, with jump links to each one. */
const EncyclopediaPage = () => {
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

/** One section (like Weapons): its heading, which the jump links point at, and a card per entry (or its groups). */
const InfoSectionList = ({ section }: { section: InfoSection }) => {
  return (
    <>
      <h3 className="section-title" id={`info-${section.id}`}>
        {section.title}
      </h3>
      {section.intro && <p className="shop-detail">{section.intro}</p>}
      {section.groups ? (
        <InfoGroups groups={section.groups} art={section.art} label={section.title} />
      ) : (
        <ul className="shop-list">
          {section.entries.map((entry) => (
            <InfoCard key={entry.id} entry={entry} art={section.art} />
          ))}
        </ul>
      )}
    </>
  )
}
