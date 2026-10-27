import { createContext, useContext } from "react";

export type ThemeSetting = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type Density = "comfortable" | "compact";
export type MotionSetting = "system" | "reduce";
export type TextSize = "small" | "default" | "large";

export interface Preferences {
  theme: ThemeSetting;
  density: Density;
  motion: MotionSetting;
  textSize: TextSize;
  sidebarCollapsed: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "system",
  density: "comfortable",
  motion: "system",
  textSize: "default",
  sidebarCollapsed: false,
};

/** Shared with public/theme-boot.js, which applies the theme before React loads. */
export const THEME_STORAGE_KEY = "converge-theme";
export const PREFERENCES_STORAGE_KEY = "converge-preferences";

export interface PreferencesContextValue extends Preferences {
  resolvedTheme: ResolvedTheme;
  update: (patch: Partial<Preferences>) => void;
  toggleTheme: () => void;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences must be used inside <PreferencesProvider>");
  return value;
}
