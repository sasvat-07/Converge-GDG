// ============================================================================
// src/context/ThemeContext.tsx — Light / Dark Theme Management
// ============================================================================
//
// WHAT THIS DOES
// Lets the user switch between three theme settings and remembers the choice:
//
//   "system"  — follow whatever the operating system is set to (the default)
//   "light"   — force the light palette, ignoring the OS
//   "dark"    — force the dark palette, ignoring the OS
//
// HOW THE CSS SIDE WORKS
// This file does NOT contain any colours. All it does is stamp an attribute
// onto the <html> element:
//
//   <html data-theme="dark">   → index.css :root[data-theme="dark"] applies
//   <html data-theme="light">  → the light palette is forced
//   <html>       (no attribute) → the @media (prefers-color-scheme) rule decides
//
// That last case is why "system" REMOVES the attribute instead of setting it
// to "system": with no attribute present, the media query in index.css is
// free to answer the question, and the OS wins.
//
// WHY A CONTEXT AND NOT JUST A useState IN THE SIDEBAR?
// The toggle lives in the sidebar, but the theme is global state. Putting it
// in context means any component can read or change it without the value
// being passed down through props. Same pattern as AuthContext/ToastContext.
// ============================================================================

import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    type ReactNode,
} from "react";

// ---------------------------------------------------------------------------
// TYPES
// ---------------------------------------------------------------------------

// What the user has CHOSEN. "system" is a real, distinct choice — it is not
// the same as having chosen light or dark.
export type ThemeSetting = "light" | "dark" | "system";

// What is actually ON SCREEN right now. "system" resolves to one of these.
// The toggle button needs this to know which icon to draw.
export type ResolvedTheme = "light" | "dark";

interface ThemeCtx {
    theme: ThemeSetting;                    // the stored preference
    resolvedTheme: ResolvedTheme;           // what the user is actually seeing
    setTheme: (t: ThemeSetting) => void;    // change the preference
    toggleTheme: () => void;                // flip between light and dark
}

// localStorage key. Pulled out as a constant so the inline boot script in
// index.html and this file cannot drift apart.
const STORAGE_KEY = "converge-theme";

const ThemeContext = createContext<ThemeCtx>({
    theme: "system",
    resolvedTheme: "light",
    setTheme: () => { },
    toggleTheme: () => { },
});

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

/**
 * Ask the browser whether the OS is currently in dark mode.
 *
 * window.matchMedia() evaluates a CSS media query from JavaScript and returns
 * an object whose `.matches` is true when the query currently applies.
 *
 * The typeof guard makes this safe if the module is ever evaluated where
 * `window` does not exist (server-side rendering, unit tests in Node).
 */
function getSystemTheme(): ResolvedTheme {
    if (typeof window === "undefined" || !window.matchMedia) return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Read the saved preference from localStorage.
 *
 * Wrapped in try/catch because localStorage THROWS (rather than returning
 * null) in some browser configurations — private windows with site data
 * blocked, for example. A theme preference is never worth crashing the app
 * over, so any failure falls back to "system".
 */
function getStoredTheme(): ThemeSetting {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === "light" || stored === "dark" || stored === "system") {
            return stored;
        }
    } catch {
        // Storage unavailable — fall through to the default.
    }
    return "system";
}

// ============================================================================
// THEME PROVIDER
// ============================================================================

export function ThemeProvider({ children }: { children: ReactNode }) {
    // Initialise from localStorage rather than defaulting to "system" and
    // correcting afterwards. Passing a FUNCTION to useState (instead of a
    // value) makes React call it only on the first render — so we do not hit
    // localStorage on every re-render.
    const [theme, setThemeState] = useState<ThemeSetting>(getStoredTheme);

    // Tracks what the OS says, kept in its own state so that a user sitting
    // on "system" sees the app follow along live if they change their OS
    // setting while the tab is open.
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

    // The theme actually being displayed: an explicit choice, or the OS.
    const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

    // ---- SUBSCRIBE TO OS THEME CHANGES ----
    // The MediaQueryList object fires a "change" event whenever the query
    // starts or stops matching, i.e. when the user flips their OS theme.
    useEffect(() => {
        if (!window.matchMedia) return;

        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = (e: MediaQueryListEvent) => {
            setSystemTheme(e.matches ? "dark" : "light");
        };

        mq.addEventListener("change", onChange);

        // CLEANUP FUNCTION — React runs whatever an effect returns when the
        // component unmounts. Without this the listener would leak.
        return () => mq.removeEventListener("change", onChange);
    }, []);

    // ---- APPLY THE THEME TO THE DOM ----
    // This is the effect that actually changes what the user sees, by
    // stamping (or clearing) data-theme on <html>. Everything else in this
    // file is bookkeeping that feeds this one operation.
    useEffect(() => {
        const root = document.documentElement;   // the <html> element

        if (theme === "system") {
            // Remove the attribute entirely so the CSS media query decides.
            root.removeAttribute("data-theme");
        } else {
            root.setAttribute("data-theme", theme);
        }

        // Keep the stored value in sync with the live value.
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch {
            // Storage unavailable — the theme still applies for this session,
            // it just will not be remembered next time.
        }
    }, [theme]);

    // ---- KEEP THE BROWSER UI IN SYNC ----
    // <meta name="theme-color"> tints browser chrome on mobile (the address
    // bar on Android Chrome, the status bar area in installed PWAs). Updating
    // it stops a white bar sitting above a dark page.
    useEffect(() => {
        let meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "theme-color");
            document.head.appendChild(meta);
        }
        meta.setAttribute("content", resolvedTheme === "dark" ? "#0a0e16" : "#f4f6fa");
    }, [resolvedTheme]);

    // useCallback keeps these function identities stable across renders, so
    // components that receive them do not re-render unnecessarily.
    const setTheme = useCallback((t: ThemeSetting) => setThemeState(t), []);

    // Flip to the opposite of what is currently VISIBLE. Toggling from
    // "system" therefore lands on the opposite of the OS setting, which is
    // what a user pressing the button expects to happen.
    const toggleTheme = useCallback(() => {
        setThemeState(resolvedTheme === "dark" ? "light" : "dark");
    }, [resolvedTheme]);

    return (
        <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

// Custom hook — the shorthand every component uses to read the theme.
export const useTheme = () => useContext(ThemeContext);
