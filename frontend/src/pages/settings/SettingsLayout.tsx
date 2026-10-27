import { Bell, Database, FileText, Palette, Shield, ShieldCheck, User } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useSession } from "../../auth/session";
import { PageHeader } from "../../components/PageHeader";

const TABS = [
  { to: "profile", label: "Profile", icon: User },
  { to: "resume", label: "Resume & skills", icon: FileText },
  { to: "appearance", label: "Appearance", icon: Palette },
  { to: "notifications", label: "Notifications", icon: Bell },
  { to: "privacy", label: "Privacy", icon: ShieldCheck },
  { to: "data", label: "Data & account", icon: Database },
] as const;

/** /settings/<tab>, deep-linkable; tabs are links (aria-current), not ARIA tabs. */
export function SettingsLayout() {
  const { isAdmin } = useSession();
  const tab = useLocation().pathname.split("/")[2];
  const tabs = isAdmin ? [...TABS, { to: "admin", label: "Admin", icon: Shield } as const] : TABS;
  const current = tabs.find((t) => t.to === tab);

  return (
    <div className="page-container">
      <PageHeader title={current ? current.label : "Settings"} heading="Settings" breadcrumbs={[{ label: "Settings", to: "/settings/profile" }]} />
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {tabs.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={`/settings/${to}`} className={({ isActive }) => `settings-nav-link${isActive ? " active" : ""}`}>
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="settings-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
