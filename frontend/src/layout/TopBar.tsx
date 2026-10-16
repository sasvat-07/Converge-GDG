import { ChevronRight, Menu, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { usePageMetaValue } from "../context/pageMeta";
import { NotificationsPopover } from "./NotificationsPopover";
import { UserMenu } from "./UserMenu";

interface TopBarProps {
  onOpenMenu: () => void;
  onOpenPalette: () => void;
  onShowShortcuts: () => void;
  onFeedback: () => void;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function TopBar({ onOpenMenu, onOpenPalette, onShowShortcuts, onFeedback }: TopBarProps) {
  const { title, breadcrumbs } = usePageMetaValue();
  return (
    <header className="topbar">
      <button type="button" className="btn btn-ghost btn-icon topbar-menu" onClick={onOpenMenu} aria-label="Open navigation menu">
        <Menu size={20} />
      </button>
      <Link to="/dashboard" className="topbar-brand">
        <img src="/favicon.svg" alt="" width={26} height={26} />
        <span>Converge</span>
      </Link>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          {breadcrumbs?.map((crumb) => (
            <li key={`${crumb.label}-${crumb.to ?? ""}`}>
              {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
              <ChevronRight size={14} aria-hidden="true" />
            </li>
          ))}
          {title && (
            <li>
              <span aria-current="page">{title}</span>
            </li>
          )}
        </ol>
      </nav>
      <div className="topbar-actions">
        <button type="button" className="topbar-search" onClick={onOpenPalette}>
          <Search size={16} aria-hidden="true" />
          <span>Search</span>
          <kbd>{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <NotificationsPopover />
        <UserMenu onShowShortcuts={onShowShortcuts} onFeedback={onFeedback} />
      </div>
    </header>
  );
}
