import { Bell, Compass, FolderGit2, FolderPlus, LayoutDashboard, Settings, Shield, User, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Keyboard shortcut shown in menus and the shortcuts sheet. */
  shortcut?: string;
  adminOnly?: boolean;
  /** Shows the pending-notification count. */
  badge?: "notifications";
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, shortcut: "g d" },
  { to: "/explore", label: "Explore", icon: Compass, shortcut: "g e" },
  { to: "/projects/mine", label: "My projects", icon: FolderGit2, shortcut: "g p" },
  { to: "/projects/new", label: "New project", icon: FolderPlus, shortcut: "n" },
  { to: "/notifications", label: "Notifications", icon: Bell, shortcut: "g n", badge: "notifications" },
  { to: "/profile", label: "Profile", icon: User, shortcut: "g u" },
  { to: "/settings", label: "Settings", icon: Settings, shortcut: "g s" },
  { to: "/settings/admin", label: "Admin", icon: Shield, adminOnly: true },
];
