import { HomeScreen } from './HomeScreen'
import { useGame } from './useGame'

/** The whole page: the title, the tab bar and the current screen. Only Home exists in phase 1. */
export function App() {
  const game = useGame()
  return (
    <main className="page">
      <header className="header">
        <h1>idle.cycat.dev</h1>
        <nav className="tabs" aria-label="Screens">
          <button type="button" className="tab tab-active" aria-current="page">
            Home
          </button>
        </nav>
      </header>
      <HomeScreen game={game} />
    </main>
  )
}
