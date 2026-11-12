"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { Toaster } from "sonner"

export type ThemePreference = "light" | "dark" | "system"
export type ResolvedTheme = "light" | "dark"

export const THEME_KEY = "cp-theme"

/** Runs in <head> before the first paint, so the page never flashes the wrong theme. Keep it tiny and dependency free. */
export const THEME_BOOT_SCRIPT = `(function(){try{var k="${THEME_KEY}",p=localStorage.getItem(k);if(p!=="light"&&p!=="dark"&&p!=="system")p="system";var r=p==="system"?(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;document.documentElement.setAttribute("data-theme",r)}catch(e){document.documentElement.setAttribute("data-theme","dark")}})()`

interface ThemeContextValue {
  preference: ThemePreference
  resolved: ResolvedTheme
  setPreference: (next: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue>({ preference: "system", resolved: "dark", setPreference: () => {} })

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    return stored === "light" || stored === "dark" || stored === "system" ? stored : "system"
  } catch {
    return "system"
  }
}

const systemTheme = (): ResolvedTheme => (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>("system")
  const [resolved, setResolved] = useState<ResolvedTheme>("dark")

  // Read what the boot script already applied, then follow the operating system while the choice is "system".
  useEffect(() => {
    const pref = readPreference()
    const media = window.matchMedia("(prefers-color-scheme: light)")
    const apply = () => {
      const next = pref === "system" ? systemTheme() : pref
      document.documentElement.setAttribute("data-theme", next)
      setResolved(next)
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from storage after hydration
    setPreferenceState(pref)
    apply()
    if (pref !== "system") return
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [preference])

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      window.localStorage.setItem(THEME_KEY, next)
    } catch {
      /* private mode: the choice still applies for this visit */
    }
    setPreferenceState(next)
  }, [])

  const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)

/** Toasts in the theme the page is in. */
export function ThemedToaster() {
  const { resolved } = useTheme()
  return <Toaster position="top-right" richColors closeButton theme={resolved} />
}
