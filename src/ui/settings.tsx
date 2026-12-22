/**
 * Settings: choices about how the game looks and feels on this device, like
 * how fast fight cards play. They aren't part of the game state (they don't
 * change the game), so they're kept in this browser's localStorage on their own.
 *
 * A React "context" hands the settings to any screen that asks, without
 * passing them down through every component in between.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'

/** How fast fight cards play. */
export type FightSpeed = 'slow' | 'normal' | 'fast'

export interface Settings {
  fightSpeed: FightSpeed
}

/** How long each speed makes a fight card take, compared with normal (0.5 = half as long). */
export const FIGHT_SPEED_TIME: Record<FightSpeed, number> = { slow: 1.5, normal: 1, fast: 0.5 }

const DEFAULTS: Settings = { fightSpeed: 'normal' }
const SETTINGS_KEY = 'idle-settings'

/** The saved settings, with the defaults filling anything missing or unreadable. */
function loadSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>
    const fightSpeed = saved.fightSpeed && saved.fightSpeed in FIGHT_SPEED_TIME ? saved.fightSpeed : DEFAULTS.fightSpeed
    return { fightSpeed }
  } catch {
    return DEFAULTS
  }
}

interface SettingsHolder {
  settings: Settings
  change: (changes: Partial<Settings>) => void
}

const SettingsContext = createContext<SettingsHolder>({ settings: DEFAULTS, change: () => {} })

/** Wraps the page so every screen can read and change the settings. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings)
  const change = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes }
    setSettings(next)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  }
  return <SettingsContext.Provider value={{ settings, change }}>{children}</SettingsContext.Provider>
}

/** The settings and a way to change them. */
export function useSettings(): SettingsHolder {
  return useContext(SettingsContext)
}

/** How long fight cards take compared with normal, from the fight speed setting. */
export function useFightTime(): number {
  return FIGHT_SPEED_TIME[useSettings().settings.fightSpeed]
}
