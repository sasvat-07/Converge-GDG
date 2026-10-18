import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { storage } from "../lib/storage";
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  PreferencesContext,
  THEME_STORAGE_KEY,
  type Preferences,
  type ResolvedTheme,
  type ThemeSetting,
} from "./preferences";

function systemTheme(): ResolvedTheme {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function loadPreferences(): Preferences {
  const stored = storage.getJson<Preferences>(PREFERENCES_STORAGE_KEY, DEFAULT_PREFERENCES);
  const theme = storage.get(THEME_STORAGE_KEY);
  if (theme === "light" || theme === "dark" || theme === "system") stored.theme = theme as ThemeSetting;
  return stored;
}

/**
 * Appearance settings (Settings → Appearance). Each one is applied as a data-* attribute on
 * <html> so CSS alone reacts to it; tokens.css and appearance.css hold the rules.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(loadPreferences);
  const [system, setSystem] = useState<ResolvedTheme>(systemTheme);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setSystem(e.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: ResolvedTheme = prefs.theme === "system" ? system : prefs.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", prefs.theme);
    root.setAttribute("data-density", prefs.density);
    root.setAttribute("data-text-size", prefs.textSize);
    if (prefs.motion === "reduce") root.setAttribute("data-motion", "reduce");
    else root.removeAttribute("data-motion");
    storage.set(THEME_STORAGE_KEY, prefs.theme);
    storage.setJson(PREFERENCES_STORAGE_KEY, prefs);
  }, [prefs]);

  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", resolvedTheme === "dark" ? "#191919" : "#efefec");
  }, [resolvedTheme]);

  const update = useCallback((patch: Partial<Preferences>) => setPrefs((p) => ({ ...p, ...patch })), []);
  const toggleTheme = useCallback(
    () => setPrefs((p) => ({ ...p, theme: (p.theme === "system" ? system : p.theme) === "dark" ? "light" : "dark" })),
    [system],
  );

  const value = useMemo(
    () => ({ ...prefs, resolvedTheme, update, toggleTheme }),
    [prefs, resolvedTheme, update, toggleTheme],
  );
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
