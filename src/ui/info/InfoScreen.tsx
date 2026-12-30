/**
 * The Info tab: the attributes, every weapon, armor, spell, miracle, garrison troop, enemy kind,
 * boss and (for admins only) quest event, with its picture and what it does. The text comes from src/info/encyclopedia.ts,
 * which reads the config files, so it always matches the game.
 *
 * It has four pages, picked with the tabs at the top: the encyclopedia,
 * Animations (every sprite animation playing, see AnimationsPage.tsx), Hero looks
 * (every hair style in every color, by gender and skin tone, see HeroLooksPage.tsx), and the
 * Battle playground (a practice battle set up by hand, see BattlePlayground.tsx).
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
import type { Game } from '../useGame'
import { classNames } from '../shared/classNames'
import { InfoCard } from './InfoCard'
import { InfoGroups } from './InfoGroups'

/** The pages the Info tab can show. */
const INFO_PAGES = ['Encyclopedia', 'Animations', 'Hero looks', 'Battle playground'] as const
type InfoPage = (typeof INFO_PAGES)[number]

/** `game` is for the battle playground, whose practice battle uses the battle screen, and to know if this is an admin (only admins see the quest events). */
export const InfoScreen = ({ game }: { game: Game }) => {
  // Which page is open. useState keeps it while the tab is open; leaving the tab resets it.
  const [page, setPage] = useState<InfoPage>('Encyclopedia')
  return (
    <section className="panel info-screen" aria-labelledby="info-title">
      <h2 id="info-title">Info</h2>
      <InfoPageTabs current={page} onPick={setPage} />
      {/* The open page, joined to its tab above. aria-labelledby names it after that tab. */}
      <div className="info-tab-panel" role="tabpanel" id={INFO_PANEL_ID} aria-labelledby={tabId(page)}>
        {page === 'Encyclopedia' && <EncyclopediaPage isAdmin={game.cloud.account.isAdmin} />}
        {page === 'Animations' && <AnimationsPage />}
        {page === 'Hero looks' && <HeroLooksPage />}
        {page === 'Battle playground' && <BattlePlayground game={game} />}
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
const pageAlong = (current: InfoPage, step: number): InfoPage => {
  const count = INFO_PAGES.length
  const index = (INFO_PAGES.indexOf(current) + step + count) % count
  return INFO_PAGES[index]
}

/** Which page a key press on the tabs moves to: arrows step, Home and End jump to the ends. null for any other key. */
const pageForKey = (current: InfoPage, key: string): InfoPage | null => {
  if (key === 'ArrowRight') return pageAlong(current, 1)
  if (key === 'ArrowLeft') return pageAlong(current, -1)
  if (key === 'Home') return INFO_PAGES[0]
  if (key === 'End') return INFO_PAGES[INFO_PAGES.length - 1]
  return null
}

/**
 * The tabs along the top that switch between the Info tab's pages. The open one is lit teal and
 * joined to the page below; a line under the row separates the tabs from each page's own buttons.
 * Only the open tab is in the Tab key order (tabIndex 0); the arrow keys move between the tabs.
 */
const InfoPageTabs = ({ current, onPick }: { current: InfoPage; onPick: (page: InfoPage) => void }) => {
  const onKeyDown = (event: KeyboardEvent) => {
    const next = pageForKey(current, event.key)
    if (!next) return
    event.preventDefault()
    onPick(next)
    // Every tab is always on screen, so the new one can take the keyboard focus straight away.
    document.getElementById(tabId(next))?.focus()
  }
  return (
    <div className="info-tabs" role="tablist" aria-label="Info pages" onKeyDown={onKeyDown}>
      {INFO_PAGES.map((name) => (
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
