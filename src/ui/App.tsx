import { useState, type CSSProperties } from 'react'
import { ArmoryScreen } from './armory/ArmoryScreen'
import { BarracksScreen } from './barracks/BarracksScreen'
import { BazaarScreen } from './bazaar/BazaarScreen'
import { CharacterMakerScreen } from './characterMaker/CharacterMakerScreen'
import { HomeScreen } from './home/HomeScreen'
import { InnScreen } from './inn/InnScreen'
import { MagicAcademyScreen } from './magicAcademy/MagicAcademyScreen'
import { MailScreen } from './mail/MailScreen'
import { unreadCount } from '../mail/inbox'
import { QuestScreen } from './quests/QuestScreen'
import { ExpeditionScreen } from './expeditions/ExpeditionScreen'
import { MapScreen } from './map/MapScreen'
import { InfoScreen } from './info/InfoScreen'
import { TempleScreen } from './temple/TempleScreen'
import { SaveBar } from './saving/SaveBar'
import { PracticeBanner } from './saving/PracticeBanner'
import { SettingsScreen } from './settings/SettingsScreen'
import { AdminScreen } from './admin/AdminScreen'
import { GiftNotice } from './saving/GiftNotice'
import { backgroundFor } from './art/backgroundFiles'
import { CornerTabs, TabBar } from './tabs/TabBar'
import type { ScreenName } from './tabs/tabLayout'
import { useGame, type Game } from './useGame'
import { ErrorBoundary } from './shared/ErrorBoundary'

/**
 * The whole page: the title, the tab bar and the current screen.
 * useGame (see useGame.ts) holds the game for the whole page; every screen gets it as `game`.
 * A new game has no character yet, so it shows the character maker (with no tabs) until you've made one.
 * During an admin's practice game (see saving/practiceGame.ts) a banner takes the save bar's place,
 * and the Admin tab is hidden, since nothing on the server may change then.
 */
export const App = () => {
  const game = useGame()
  // The key starts the page fresh (on Home, like a new player) when a practice game starts or ends.
  return <GamePage key={game.practice.on ? 'practice' : 'real'} game={game} />
}

/** The page for one game (the real one or the practice one), with its tabs. */
const GamePage = ({ game }: { game: Game }) => {
  // useState remembers which tab is open. Changing it redraws the page with the new screen.
  const [picked, setScreen] = useState<ScreenName>('Home')
  const { isAdmin } = game.cloud.account
  const adminTab = isAdmin && !game.practice.on
  // The Admin tab is only there for the admin: after signing out (or in a practice game), Home shows instead.
  const screen = picked === 'Admin' && !adminTab ? 'Home' : picked

  if (game.state.playerHeroId === null) return <NewGamePage game={game} />
  return (
    <main className="page">
      <header className="header">
        <CornerTabs current={screen} onPick={setScreen} isAdmin={adminTab} />
        <h1>idle.cycat.dev</h1>
        <SaveLine game={game} />
        <TabBar current={screen} onPick={setScreen} unreadMail={unreadCount(game.state.mail)} />
      </header>
      {/* "You got 5 gold" when the admin's gift comes in, over every screen until OK is pressed. */}
      <GiftNotice game={game} />
      {/* The screen's pixel-art scene sits behind its panel (see .screen-art in src/ui/page.css). */}
      <div className="screen-art" style={screenArtStyle(screen)}>
        {/* If the screen throws while drawing, only it is swapped for a message: the tabs and saving keep working.
            The key starts the safety net fresh on each tab, so opening another tab and coming back tries again. */}
        <ErrorBoundary key={screen}>
          <CurrentScreen screen={screen} game={game} onPick={setScreen} />
        </ErrorBoundary>
      </div>
    </main>
  )
}

/** The page for a new game: the title and save bar as usual, then the character maker in place of the tabs. */
const NewGamePage = ({ game }: { game: Game }) => {
  return (
    <main className="page">
      <header className="header">
        <h1>idle.cycat.dev</h1>
        <SaveLine game={game} />
      </header>
      <div className="screen-art" style={screenArtStyle('Home')}>
        <CharacterMakerScreen game={game} />
      </div>
    </main>
  )
}

/** The line under the title: the practice game's banner while one is played, otherwise the save bar. */
const SaveLine = ({ game }: { game: Game }) => {
  return game.practice.on ? <PracticeBanner practice={game.practice} /> : <SaveBar cloud={game.cloud} />
}

/**
 * Hands the screen's background picture to the CSS as a custom property (a CSS
 * variable), which page.css then layers under a dark tint behind the panel.
 */
const screenArtStyle = (screen: ScreenName): CSSProperties => {
  // TypeScript doesn't know about made-up CSS properties like --screen-art, hence the cast.
  return { '--screen-art': `url('${backgroundFor(screen)}')` } as CSSProperties
}

/** The screen for the open tab. Only that one is drawn; the others aren't on the page at all. `onPick` lets a screen open another tab. */
const CurrentScreen = ({ screen, game, onPick }: { screen: ScreenName; game: Game; onPick: (screen: ScreenName) => void }) => {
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
    case 'Bazaar':
      return <BazaarScreen game={game} />
    case 'Magic Academy':
      return <MagicAcademyScreen game={game} />
    case 'Temple':
      return <TempleScreen game={game} />
    case 'Quests':
      return <QuestScreen game={game} />
    case 'Expeditions':
      // A trip under way plays on the Quests screen, so this board can send you there.
      return <ExpeditionScreen game={game} onOpenQuests={() => onPick('Quests')} />
    case 'Mail':
      return <MailScreen game={game} onOpenMap={() => onPick('Map')} />
    case 'Info':
      return <InfoScreen game={game} isAdmin={game.cloud.account.isAdmin} />
    case 'Settings':
      return <SettingsScreen game={game} />
    case 'Admin':
      return <AdminScreen myEmail={game.cloud.account.email ?? ''} />
  }
}
