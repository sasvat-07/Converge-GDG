import { ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useRequestSummary } from "../api/queries";
import { useSession } from "../auth/session";
import { usePreferences } from "../context/preferences";
import { NAV_ITEMS } from "./navigation";

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const { isAdmin } = useSession();
  const { sidebarCollapsed, update } = usePreferences();
  const { data: summary } = useRequestSummary();
  const location = useLocation();

  // Lock page scroll while the mobile drawer is open. (AppShell closes it on navigation.)
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onMobileClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen, onMobileClose]);

  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const pending = summary?.total ?? 0;

  return (
    <>
      {mobileOpen && <div className="sidebar-overlay" onClick={onMobileClose} aria-hidden="true" />}
      <aside
        className={`sidebar${mobileOpen ? " open" : ""}${sidebarCollapsed ? " sidebar--collapsed" : ""}`}
        aria-label="Sidebar"
      >
        <div className="sidebar-brand">
          <img src="/favicon.svg" alt="" className="sidebar-brand-logo" width={32} height={32} />
          <h2>Converge</h2>
          <button className="sidebar-close" onClick={onMobileClose} aria-label="Close navigation menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main">
          {items.map((item) => {
            const Icon = item.icon;
            const showBadge = item.badge === "notifications" && pending > 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/projects/mine"}
                className={({ isActive }) => {
                  // "Settings" covers every settings tab except Admin, which has its own entry.
                  const active =
                    item.to === "/settings" ? isActive && !location.pathname.startsWith("/settings/admin") : isActive;
                  return `sidebar-link${active ? " active" : ""}`;
                }}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <span className="sidebar-link-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="sidebar-link-label">{item.label}</span>
                {showBadge && (
                  <span className="sidebar-badge">
                    {pending}
                    <span className="sr-only"> pending</span>
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => update({ sidebarCollapsed: !sidebarCollapsed })}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={sidebarCollapsed}
          >
            {sidebarCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            <span className="sidebar-link-label">Collapse</span>
          </button>
        </div>
      </aside>
    </>
  );
}
