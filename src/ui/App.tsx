import { useState, type CSSProperties } from 'react'
import { ArmoryScreen } from './armory/ArmoryScreen'
import { BarracksScreen } from './barracks/BarracksScreen'
import { HomeScreen } from './home/HomeScreen'
import { InnScreen } from './inn/InnScreen'
import { MagicAcademyScreen } from './magicAcademy/MagicAcademyScreen'
import { MailScreen } from './mail/MailScreen'
import { unreadCount } from '../mail/inbox'
import { QuestScreen } from './quests/QuestScreen'
import { MapScreen } from './map/MapScreen'
import { InfoScreen } from './info/InfoScreen'
import { TempleScreen } from './temple/TempleScreen'
import { SaveBar } from './saving/SaveBar'
import { SettingsScreen } from './settings/SettingsScreen'
import { backgroundFor } from './art/backgroundFiles'
import { tabLabel } from './tabs/tabLabel'
import { CORNER_TABS, TAB_LAYOUT, tabIconUrl, type ScreenName, type TabGroup } from './tabs/tabLayout'
import { useGame, type Game } from './useGame'
import { classNames } from './shared/classNames'

/**
 * The whole page: the title, the tab bar and the current screen.
 * useGame (see useGame.ts) holds the game for the whole page; every screen gets it as `game`.
 */
export function App() {
  const game = useGame()
  // useState remembers which tab is open. Changing it redraws the page with the new screen.
  const [screen, setScreen] = useState<ScreenName>('Home')

  return (
    <main className="page">
      <header className="header">
        <CornerTabs current={screen} onPick={setScreen} />
        <h1>idle.cycat.dev</h1>
        <SaveBar cloud={game.cloud} />
        <TabBar current={screen} onPick={setScreen} unreadMail={unreadCount(game.state.mail)} />
      </header>
      {/* The screen's pixel-art scene sits behind its panel (see index.css, .screen-art). */}
      <div className="screen-art" style={screenArtStyle(screen)}>
        <CurrentScreen screen={screen} game={game} onPick={setScreen} />
      </div>
    </main>
  )
}

/**
 * Hands the screen's background picture to the CSS as a custom property (a CSS
 * variable), which index.css then layers under a dark tint behind the panel.
 */
function screenArtStyle(screen: ScreenName): CSSProperties {
  // TypeScript doesn't know about made-up CSS properties like --screen-art, hence the cast.
  return { '--screen-art': `url('${backgroundFor(screen)}')` } as CSSProperties
}

/** The screen for the open tab. Only that one is drawn; the others aren't on the page at all. `onPick` lets a screen open another tab. */
function CurrentScreen({ screen, game, onPick }: { screen: ScreenName; game: Game; onPick: (screen: ScreenName) => void }) {
  switch (screen) {
    case 'Home':
      return <HomeScreen game={game} />
    case 'Map':
      return <MapScreen game={game} />
    case 'Inn':
      return <InnScreen game={game} />
    case 'Barracks':
      return <BarracksScreen game={game} />
    case 'Armory':
      return <ArmoryScreen game={game} />
    case 'Magic Academy':
      return <MagicAcademyScreen game={game} />
    case 'Temple':
      return <TempleScreen game={game} />
    case 'Quests':
      return <QuestScreen game={game} />
    case 'Mail':
      return <MailScreen game={game} onOpenMap={() => onPick('Map')} />
    case 'Info':
      return <InfoScreen game={game} />
    case 'Settings':
      return <SettingsScreen game={game} />
  }
}

/**
 * The tab buttons, laid out as TAB_LAYOUT says (see tabLayout.ts): single tabs, and the
 * Unit management group with its own label around its tabs. The open tab is highlighted.
 */
function TabBar({ current, onPick, unreadMail }: { current: ScreenName; onPick: (screen: ScreenName) => void; unreadMail: number }) {
  return (
    <nav className="tabs" aria-label="Screens">
      {TAB_LAYOUT.map((item) =>
        typeof item === 'string' ? (
          <TabButton key={item} name={item} current={current} onPick={onPick} unreadMail={unreadMail} />
        ) : (
          <TabGroupBox key={item.group} group={item} current={current} onPick={onPick} unreadMail={unreadMail} />
        ),
      )}
    </nav>
  )
}

/** Info and Settings, on their own in the top right corner of the page. */
function CornerTabs({ current, onPick }: { current: ScreenName; onPick: (screen: ScreenName) => void }) {
  return (
    <nav className="corner-tabs" aria-label="Info and settings">
      {CORNER_TABS.map((name) => (
        <TabButton key={name} name={name} current={current} onPick={onPick} unreadMail={0} />
      ))}
    </nav>
  )
}

interface TabProps {
  current: ScreenName
  onPick: (screen: ScreenName) => void
  unreadMail: number
}

/** A labeled box around a group of tabs, like Unit management. */
function TabGroupBox({ group, ...tabProps }: TabProps & { group: TabGroup }) {
  return (
    <div className="tab-group" role="group" aria-label={group.group}>
      <span className="tab-group-label">
        <img className="tab-icon" src={tabIconUrl(group.group)} alt="" />
        {group.group}
      </span>
      <div className="tab-group-tabs">
        {group.screens.map((name) => (
          <TabButton key={name} name={name} {...tabProps} />
        ))}
      </div>
    </div>
  )
}

/** One tab: its icon and name. The Mail tab shows how many letters are unread, like "Mail (2)". */
function TabButton({ name, current, onPick, unreadMail }: TabProps & { name: ScreenName }) {
  return (
    <button
      type="button"
      className={classNames('tab', name === current && 'tab-active')}
      aria-current={name === current ? 'page' : undefined}
      onClick={() => onPick(name)}
    >
      <img className="tab-icon" src={tabIconUrl(name)} alt="" />
      {tabLabel(name, unreadMail)}
    </button>
  )
}
