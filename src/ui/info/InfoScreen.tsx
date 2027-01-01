/**
 * The Info tab: the attributes, every weapon, armor (with gear tiers and amulets), spell, miracle,
 * item, unique hero, garrison troop, village building, ship, enemy kind and boss, how quests,
 * expeditions and scouting parties work, and (for admins only) every quest event, with its
 * picture and what it does. The text comes from src/info/encyclopedia.ts,
 * which reads the config files, so it always matches the game.
 *
 * It has four pages, picked with the tabs at the top: the encyclopedia,
 * Animations (every sprite animation playing, see AnimationsPage.tsx), Hero looks
 * (every hair style in every color, by gender and skin tone, see HeroLooksPage.tsx), and the
 * Battle playground (a practice battle set up by hand, see BattlePlayground.tsx). Admins get a
 * fifth, Previews (looks at features not in the game yet, see previews/PreviewsPage.tsx);
 * everyone else never sees its tab. Admins also get a Try a new game (not saved) button at the
 * top (PracticeStartButton.tsx), hidden while that practice game is being played.
 *
 * The page tabs follow the usual pattern for tabs on the web (role="tablist" and "tab", which
 * screen readers announce as tabs): Tab moves onto the open tab, the arrow keys (and Home / End)
 * move between tabs, and the open page sits below in a role="tabpanel" box. The whole Info tab
 * is wide (see .page:has(.info-screen) in info.css), so every page has room.
 */
import { useState, type KeyboardEvent } from 'react'
import { infoSections, type InfoSection } from '../../info/encyclopedia'
import { AnimationsPage } from './AnimationsPage'
import { HeroLooksPage } from './HeroLooksPage'
import { BattlePlayground } from './playground/BattlePlayground'
import { PreviewsPage } from './previews/PreviewsPage'
import { PracticeStartButton } from './PracticeStartButton'
import type { Game } from '../useGame'
import { classNames } from '../shared/classNames'
import { InfoCard } from './InfoCard'
import { InfoGroups } from './InfoGroups'

/** The pages everyone sees on the Info tab. */
const EVERYONE_PAGES = ['Encyclopedia', 'Animations', 'Hero looks', 'Battle playground'] as const
/** Every page the Info tab can show: everyone's, then the admins' own. */
type InfoPage = (typeof EVERYONE_PAGES)[number] | 'Previews'

/** The pages this player gets: admins have Previews at the end too. */
const infoPagesFor = (isAdmin: boolean): readonly InfoPage[] => {
  return isAdmin ? [...EVERYONE_PAGES, 'Previews'] : EVERYONE_PAGES
}

/**
 * `game` is for the battle playground, whose practice battle uses the battle screen, and the practice game button.
 * `isAdmin` (from the signed-in account, see App.tsx) adds the Previews page, the quest events and the practice game button.
 */
export const InfoScreen = ({ game, isAdmin = false }: { game: Game; isAdmin?: boolean }) => {
  const pages = infoPagesFor(isAdmin)
  // Which page is open. useState keeps it while the tab is open; leaving the tab resets it.
  const [picked, setPage] = useState<InfoPage>('Encyclopedia')
  // If the account stops being an admin while Previews is open, fall back to the first page.
  const page = pages.includes(picked) ? picked : pages[0]
  return (
    <section className="panel info-screen" aria-labelledby="info-title">
      <h2 id="info-title">Info</h2>
      {isAdmin && !game.practice.on && <PracticeStartButton game={game} />}
      <InfoPageTabs pages={pages} current={page} onPick={setPage} />
      {/* The open page, joined to its tab above. aria-labelledby names it after that tab. */}
      <div className="info-tab-panel" role="tabpanel" id={INFO_PANEL_ID} aria-labelledby={tabId(page)}>
        {page === 'Encyclopedia' && <EncyclopediaPage isAdmin={isAdmin} />}
        {page === 'Animations' && <AnimationsPage />}
        {page === 'Hero looks' && <HeroLooksPage />}
        {page === 'Battle playground' && <BattlePlayground game={game} />}
        {page === 'Previews' && <PreviewsPage />}
      </div>
    </section>
  )
}

/** The id of the box the open page sits in (each tab says it controls this box). */
const INFO_PANEL_ID = 'info-tab-panel'

/** A page's tab's id, like "info-tab-Hero-looks" (ids can't have spaces). */
const tabId = (page: InfoPage): string => {
  return `info-tab-${page.replace(/\s+/g, '-')}`
}

/** The page whose tab is `step` places along from `current` (-1 is the one to the left), wrapping round at the ends. */
const pageAlong = (pages: readonly InfoPage[], current: InfoPage, step: number): InfoPage => {
  const count = pages.length
  const index = (pages.indexOf(current) + step + count) % count
  return pages[index]
}

/** Which page a key press on the tabs moves to: arrows step, Home and End jump to the ends. null for any other key. */
const pageForKey = (pages: readonly InfoPage[], current: InfoPage, key: string): InfoPage | null => {
  if (key === 'ArrowRight') return pageAlong(pages, current, 1)
  if (key === 'ArrowLeft') return pageAlong(pages, current, -1)
  if (key === 'Home') return pages[0]
  if (key === 'End') return pages[pages.length - 1]
  return null
}

/**
 * The tabs along the top that switch between the Info tab's pages. The open one is lit teal and
 * joined to the page below; a line under the row separates the tabs from each page's own buttons.
 * Only the open tab is in the Tab key order (tabIndex 0); the arrow keys move between the tabs.
 */
const InfoPageTabs = ({ pages, current, onPick }: { pages: readonly InfoPage[]; current: InfoPage; onPick: (page: InfoPage) => void }) => {
  const onKeyDown = (event: KeyboardEvent) => {
    const next = pageForKey(pages, current, event.key)
    if (!next) return
    event.preventDefault()
    onPick(next)
    // Every tab is always on screen, so the new one can take the keyboard focus straight away.
    document.getElementById(tabId(next))?.focus()
  }
  return (
    <div className="info-tabs" role="tablist" aria-label="Info pages" onKeyDown={onKeyDown}>
      {pages.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          id={tabId(name)}
          aria-selected={name === current}
          aria-controls={INFO_PANEL_ID}
          tabIndex={name === current ? 0 : -1}
          className={classNames('info-tab', name === current && 'info-tab-open')}
          data-testid={`info-page-${name}`}
          onClick={() => onPick(name)}
        >
          {name}
        </button>
      ))}
    </div>
  )
}

/** Every section of the encyclopedia, with jump links to each one. The quest events are there for admins only. */
const EncyclopediaPage = ({ isAdmin }: { isAdmin: boolean }) => {
  const sections = infoSections({ isAdmin })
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
