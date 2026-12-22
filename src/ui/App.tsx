import { useState } from 'react'
import { ArmoryScreen } from './ArmoryScreen'
import { BarracksScreen } from './BarracksScreen'
import { HomeScreen } from './HomeScreen'
import { InnScreen } from './InnScreen'
import { MagicAcademyScreen } from './MagicAcademyScreen'
import { MailScreen } from './MailScreen'
import { unreadCount } from '../mail/inbox'
import { QuestScreen } from './QuestScreen'
import { MapScreen } from './map/MapScreen'
import { InfoScreen } from './InfoScreen'
import { TempleScreen } from './TempleScreen'
import { SaveBar } from './SaveBar'
import { SettingsScreen } from './SettingsScreen'
import { tabLabel } from './tabLabel'
import { useGame, type Game } from './useGame'

/** The screens the tab bar can switch between. Battles happen inside Quests, at a quest's last stop. */
const SCREENS = ['Home', 'Map', 'Inn', 'Barracks', 'Armory', 'Magic Academy', 'Temple', 'Quests', 'Mail', 'Info', 'Settings'] as const
type ScreenName = (typeof SCREENS)[number]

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
        <h1>idle.cycat.dev</h1>
        <SaveBar cloud={game.cloud} />
        <TabBar current={screen} onPick={setScreen} unreadMail={unreadCount(game.state.mail)} />
      </header>
      <CurrentScreen screen={screen} game={game} />
    </main>
  )
}

/** The screen for the open tab. Only that one is drawn; the others aren't on the page at all. */
function CurrentScreen({ screen, game }: { screen: ScreenName; game: Game }) {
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
      return <MailScreen game={game} />
    case 'Info':
      return <InfoScreen />
    case 'Settings':
      return <SettingsScreen game={game} />
  }
}

/** One button per screen. The open one is highlighted. The Mail tab shows how many letters are unread, like "Mail (2)". */
function TabBar({ current, onPick, unreadMail }: { current: ScreenName; onPick: (screen: ScreenName) => void; unreadMail: number }) {
  return (
    <nav className="tabs" aria-label="Screens">
      {SCREENS.map((name) => (
        <button
          key={name}
          type="button"
          className={name === current ? 'tab tab-active' : 'tab'}
          aria-current={name === current ? 'page' : undefined}
          onClick={() => onPick(name)}
        >
          {tabLabel(name, unreadMail)}
        </button>
      ))}
    </nav>
  )
}
