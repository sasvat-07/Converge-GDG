import { HelpCircle, Keyboard, LogOut, MessageSquarePlus, Moon, Settings, Sun, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useMe, useSession } from "../auth/session";
import { Avatar } from "../components/Avatar";
import { usePreferences } from "../context/preferences";
import { useDisclosure } from "../lib/useDisclosure";

interface UserMenuProps {
  onShowShortcuts: () => void;
  onFeedback: () => void;
}

export function UserMenu({ onShowShortcuts, onFeedback }: UserMenuProps) {
  const me = useMe();
  const { signOut } = useSession();
  const { resolvedTheme, toggleTheme } = usePreferences();
  const { open, toggle, close, containerRef, triggerRef } = useDisclosure();
  const navigate = useNavigate();
  const name = me.profile.name ?? me.user.email;

  const choose = (action: () => void) => () => {
    close(false);
    action();
  };

  return (
    <div className="menu" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="topbar-user"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <Avatar name={name} color={me.profile.avatarColor} size="sm" />
        <span className="sr-only">Account menu for {name}</span>
      </button>
      {open && (
        <div className="menu-panel" role="menu" aria-label="Account">
          <div className="menu-header">
            <strong>{name}</strong>
            <span>{me.user.email}</span>
          </div>
          <Link role="menuitem" className="menu-item" to="/profile" onClick={() => close(false)}>
            <User size={16} aria-hidden="true" /> Your profile
          </Link>
          <Link role="menuitem" className="menu-item" to="/settings/profile" onClick={() => close(false)}>
            <Settings size={16} aria-hidden="true" /> Settings
          </Link>
          <button role="menuitem" type="button" className="menu-item" onClick={choose(toggleTheme)}>
            {resolvedTheme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
          </button>
          <button role="menuitem" type="button" className="menu-item" onClick={choose(onShowShortcuts)}>
            <Keyboard size={16} aria-hidden="true" /> Keyboard shortcuts
          </button>
          <Link role="menuitem" className="menu-item" to="/help" onClick={() => close(false)}>
            <HelpCircle size={16} aria-hidden="true" /> Help
          </Link>
          <button role="menuitem" type="button" className="menu-item" onClick={choose(onFeedback)}>
            <MessageSquarePlus size={16} aria-hidden="true" /> Send feedback
          </button>
          <div className="menu-separator" role="separator" />
          <button
            role="menuitem"
            type="button"
            className="menu-item menu-item--danger"
            onClick={choose(() => {
              signOut();
              navigate("/login");
            })}
          >
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
