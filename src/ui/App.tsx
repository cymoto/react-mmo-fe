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
import { useGame } from './useGame'

/** The screens the tab bar can switch between. Battles happen inside Quests, at a quest's last stop. */
const SCREENS = ['Home', 'Map', 'Inn', 'Barracks', 'Armory', 'Magic Academy', 'Temple', 'Quests', 'Mail', 'Info', 'Settings'] as const
type ScreenName = (typeof SCREENS)[number]

/** The whole page: the title, the tab bar and the current screen. */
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
      {screen === 'Home' && <HomeScreen game={game} />}
      {screen === 'Map' && <MapScreen game={game} />}
      {screen === 'Inn' && <InnScreen game={game} />}
      {screen === 'Armory' && <ArmoryScreen game={game} />}
      {screen === 'Barracks' && <BarracksScreen game={game} />}
      {screen === 'Magic Academy' && <MagicAcademyScreen game={game} />}
      {screen === 'Temple' && <TempleScreen game={game} />}
      {screen === 'Quests' && <QuestScreen game={game} />}
      {screen === 'Mail' && <MailScreen game={game} />}
      {screen === 'Info' && <InfoScreen />}
      {screen === 'Settings' && <SettingsScreen game={game} />}
    </main>
  )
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
          {name === 'Mail' && unreadMail > 0 ? `Mail (${unreadMail})` : name}
        </button>
      ))}
    </nav>
  )
}
