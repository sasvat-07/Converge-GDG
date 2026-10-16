// ============================================================================
// src/components/Sidebar.tsx — Navigation Sidebar Component
// ============================================================================
//
// This component renders the left-hand navigation sidebar visible on all
// protected pages. It includes:
//   • Brand logo/name
//   • Navigation links (Dashboard, Explore, New Project, Notifications, Profile)
//   • Notification badge (shows count of pending requests)
//   • A light / system / dark theme switcher
//   • User info + logout button at the bottom
//   • Mobile-responsive: collapses to a hamburger menu on small screens
//
// REACT CONCEPTS USED:
//   • NavLink — Like <a> but with built-in "active" state detection
//   • useLocation — Hook that returns the current URL path
//   • useNavigate — Hook that returns a function to programmatically change URLs
//   • useEffect — Runs the notification count API call on every page navigation
//   • useState — Manages mobile sidebar open/close state and notification count
// ============================================================================

import { NavLink, useLocation, useNavigate } from "react-router-dom";
// NavLink    — Like a regular <Link> but adds an "active" CSS class when the
//              user is on that page. Great for highlighting the current nav item.
//              It also sets aria-current="page" automatically, which is how
//              screen readers announce "you are here".
// useLocation — Returns an object with the current URL info (pathname, search, hash).
//               We use it as a dependency to re-fetch notifications on page changes.
// useNavigate — Returns a function to change the URL programmatically (like
//               window.location.href but without a full page reload).

import { useAuth } from "../context/AuthContext";
import { useTheme, type ThemeSetting } from "../context/ThemeContext";
import { useEffect, useState } from "react";
import { getIncomingRequests } from "../api/client";

// Icon imports from lucide-react — a library of clean SVG icon components.
// Each icon is a React component: <LayoutDashboard /> renders an SVG icon.
import {
    LayoutDashboard,
    Compass,
    FolderPlus,
    Bell,
    User,
    LogOut,
    Menu,
    X,
    Sun,
    Moon,
    Monitor,
    type LucideIcon,
} from "lucide-react";

// ---- THEME SWITCHER OPTIONS ----
// Declared outside the component so the array is created once at module load
// rather than rebuilt on every render.
//
// `as const` (at the end) tells TypeScript to treat these as exact literal
// values rather than widening them to `string`. That is what makes `opt.value`
// assignable to the ThemeSetting union when we pass it to setTheme() below —
// without it, TypeScript would only know the values are `string`.
const THEME_OPTIONS: readonly { value: ThemeSetting; label: string; icon: LucideIcon }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "system", label: "System", icon: Monitor },
    { value: "dark", label: "Dark", icon: Moon },
] as const;

export default function Sidebar() {
    // ---- HOOKS ----
    // Hooks are special functions that "hook into" React features.
    // RULES: Hooks must be called at the TOP of the component (never inside if/for).

    const { profile, logout } = useAuth();      // Get user profile and logout function
    const { theme, setTheme } = useTheme();      // Current theme preference + setter
    const navigate = useNavigate();              // Function to change URL: navigate("/login")
    const location = useLocation();              // Current URL info: { pathname: "/dashboard", ... }
    const [open, setOpen] = useState(false);     // Mobile sidebar open/close toggle
    const [notifCount, setNotifCount] = useState(0);  // Number of pending notifications

    // ---- FETCH NOTIFICATION COUNT ----
    // This useEffect runs every time the URL path changes (user navigates to a new page).
    // It calls the API to get the count of pending requests for the notification badge.
    useEffect(() => {
        getIncomingRequests()
            .then((r) => setNotifCount(r.filter((n) => (n as any).status === "PENDING").length))
            // .then() chains: the API returns an array → we filter for PENDING → count them
            // `as any` is a type cast that bypasses TypeScript checks (not ideal but works)
            .catch(() => { });
        // .catch() swallows errors silently — if the API fails, the badge just shows 0
    }, [location.pathname]);
    // ↑ [location.pathname] dependency: re-run when URL changes (e.g., /dashboard → /explore)

    // ---- CLOSE THE MOBILE DRAWER WITH THE ESCAPE KEY ----
    // Any UI that opens over the page should be dismissible from the keyboard.
    // Without this, a keyboard-only user who opens the drawer has no way to
    // close it — the overlay is only clickable with a pointer.
    useEffect(() => {
        // Nothing to listen for while the drawer is shut. Returning early
        // also means we are not holding a global listener the whole time.
        if (!open) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", onKeyDown);

        // CLEANUP — React runs the returned function when the effect is torn
        // down (here: when `open` flips to false, or the component unmounts).
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open]);

    // ---- LOCK PAGE SCROLL BEHIND THE MOBILE DRAWER ----
    // Without this, scrolling while the drawer is open scrolls the page
    // underneath it, which feels broken on touch devices.
    useEffect(() => {
        if (!open) return;

        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        // Restore whatever the value was before, rather than hardcoding
        // "auto" — that way we never clobber a style someone else set.
        return () => { document.body.style.overflow = previous; };
    }, [open]);

    // ---- LOGOUT HANDLER ----
    // Clears auth state (via context) and redirects to login page
    const handleLogout = () => {
        logout();                // Clear token + profile from AuthContext
        navigate("/login");     // Redirect to login page
    };

    // ---- COMPUTE INITIALS ----
    // For the avatar circle, we show the user's initials (e.g., "John Doe" → "JD").
    // This is a computed value — it recalculates on every render (which is fine,
    // it's a simple string operation, not an expensive computation).
    const initials =
        profile?.name                  // Optional chaining: if profile or name is null, stop here
            ?.split(" ")               // "John Doe" → ["John", "Doe"]
            .map((w) => w[0])          // ["John", "Doe"] → ["J", "D"]
            .join("")                  // ["J", "D"] → "JD"
            .slice(0, 2)              // Take max 2 characters
            .toUpperCase() || "?";    // Fallback to "?" if name is null

    // ---- NAVIGATION LINKS CONFIGURATION ----
    // This array defines all the sidebar navigation items.
    // Each object has: path, label, icon component, and optional badge count.
    // We .map() over this array below to render the links.
    const allLinks = [
        { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
        { to: "/explore", label: "Explore", icon: <Compass /> },
        { to: "/projects/new", label: "New Project", icon: <FolderPlus /> },
        {
            to: "/notifications",
            label: "Notifications",
            icon: <Bell />,
            badge: notifCount > 0 ? notifCount : undefined,
            // `undefined` means "no badge" — the && check below won't render anything
        },
        { to: "/profile", label: "Profile", icon: <User /> },
    ];

    // Filter links: Admin users only see the Profile page
    const links = profile?.role === "admin"
        ? allLinks.filter(l => l.to === "/profile")
        : allLinks;

    // ---- JSX (THE UI) ----
    // <> ... </> is a FRAGMENT — it lets you return multiple elements without adding
    // an extra wrapper div. Fragments don't create any DOM element.
    return (
        <>
            {/* ============================================================= */}
            {/* MOBILE HEADER — Only visible on small screens (via CSS)        */}
            {/* ============================================================= */}
            {/* On mobile, the sidebar is hidden. This header shows a hamburger */}
            {/* button to open it as a slide-over panel.                       */}
            <div className="mobile-header">
                <button
                    className="mobile-header-btn"
                    onClick={() => setOpen(true)}
                    aria-label="Open navigation menu"
                    // aria-expanded tells assistive tech whether the thing this
                    // button controls is currently open or closed.
                    aria-expanded={open}
                >
                    <Menu size={20} />
                </button>

                <div className="mobile-header-brand">
                    <div className="sidebar-brand-icon" aria-hidden="true">C</div>
                    <h2>Converge</h2>
                </div>

                {/* The unread count is worth surfacing on mobile too, since the
                    sidebar badge is hidden behind the hamburger. */}
                <button
                    className="mobile-header-btn"
                    onClick={() => navigate("/notifications")}
                    aria-label={
                        notifCount > 0
                            ? `Notifications, ${notifCount} pending`
                            : "Notifications"
                    }
                >
                    <Bell size={19} />
                    {/* A small dot rather than a number — there is no room for
                        digits at this size, and "something is waiting" is the
                        only signal needed here. */}
                    {notifCount > 0 && <span className="mobile-header-dot" />}
                </button>
            </div>

            {/* OVERLAY — Semi-transparent backdrop behind the mobile sidebar */}
            {/* Clicking it closes the sidebar. Only renders when open=true.  */}
            {open && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* ============================================================= */}
            {/* SIDEBAR — The main navigation panel                           */}
            {/* ============================================================= */}
            {/* Template literal class: `sidebar ${open ? "open" : ""}`        */}
            {/* When open=true, adds the "open" class which triggers CSS to    */}
            {/* slide the sidebar into view on mobile.                         */}
            <aside className={`sidebar ${open ? "open" : ""}`}>
                {/* ---- BRAND SECTION ---- */}
                <div className="sidebar-brand">
                    {/* aria-hidden on the decorative "C" mark — the adjacent
                        heading already says "Converge", so announcing the
                        letter too would just be noise. */}
                    <div className="sidebar-brand-icon" aria-hidden="true">C</div>
                    <h2>Converge</h2>

                    {/* Close button — only shown while the mobile drawer is open.
                        Visibility is handled in CSS via the parent's .open class
                        rather than an inline style, so the styling stays in the
                        stylesheet where it can respond to media queries. */}
                    <button
                        className="sidebar-close"
                        onClick={() => setOpen(false)}
                        aria-label="Close navigation menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* ---- NAVIGATION LINKS ---- */}
                {/* <nav> is a landmark element: assistive tech can jump straight
                    to it. The aria-label distinguishes it from any other nav. */}
                <nav className="sidebar-nav" aria-label="Main navigation">
                    <span className="sidebar-section-label">Navigation</span>
                    {/* .map() iterates over the links array and renders a NavLink for each */}
                    {links.map((l) => (
                        <NavLink
                            key={l.to}
                            // `key` is required for list items — React uses it to track changes
                            to={l.to}
                            // NavLink's className prop can be a FUNCTION that receives { isActive }.
                            // This is how NavLink knows to highlight the current page's link.
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? "active" : ""}`
                            }
                            onClick={() => setOpen(false)}  // Close mobile sidebar on navigation
                        >
                            <span className="sidebar-link-icon" aria-hidden="true">{l.icon}</span>
                            <span className="sidebar-link-label">{l.label}</span>
                            {/* Notification badge — only renders if l.badge is truthy.
                                The visible number is for sighted users; the sr-only
                                text spells out what it means for everyone else. */}
                            {l.badge && (
                                <span className="sidebar-badge">
                                    {l.badge}
                                    <span className="sr-only"> pending</span>
                                </span>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* ---- FOOTER — Theme switcher + user info + logout ---- */}
                <div className="sidebar-footer">
                    {/* ========================================================= */}
                    {/* THEME SWITCHER                                            */}
                    {/* ========================================================= */}
                    {/* A three-way segmented control rather than a single on/off  */}
                    {/* toggle, because "follow my system setting" is a genuinely  */}
                    {/* different choice from "always light" or "always dark" —    */}
                    {/* and a binary switch cannot express it.                     */}
                    {/*                                                            */}
                    {/* role="radiogroup" + aria-checked is the correct pattern for */}
                    {/* "pick exactly one of these", and it makes the control       */}
                    {/* announce itself properly to screen readers.                */}
                    <div
                        className="theme-switcher"
                        role="radiogroup"
                        aria-label="Colour theme"
                    >
                        {THEME_OPTIONS.map((opt) => {
                            // Capitalised so JSX treats it as a component, not an
                            // HTML tag: <Icon /> works, <opt.icon /> would not.
                            const Icon = opt.icon;
                            const isActive = theme === opt.value;

                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={isActive}
                                    className={`theme-switcher-btn ${isActive ? "active" : ""}`}
                                    onClick={() => setTheme(opt.value)}
                                    title={`${opt.label} theme`}
                                >
                                    <Icon size={15} aria-hidden="true" />
                                    <span className="sr-only">{opt.label} theme</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="sidebar-user">
                        <div className="sidebar-avatar" aria-hidden="true">{initials}</div>
                        <div className="sidebar-user-info">
                            {/* Optional chaining: profile?.name safely handles null profile */}
                            <div className="name">{profile?.name || "User"}</div>
                            <div className="email">{profile?.email || ""}</div>
                        </div>
                        <button
                            className="sidebar-logout"
                            onClick={handleLogout}
                            title="Log out"
                            aria-label="Log out"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}
