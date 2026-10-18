import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ConsentBanner } from "../components/ConsentBanner";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { usePreferences } from "../context/preferences";
import { PageMetaProvider } from "../context/PageMetaProvider";
import { useHotkeys } from "../lib/hooks";
import { CommandPalette } from "./CommandPalette";
import { FeedbackDialog } from "./FeedbackDialog";
import { NAV_ITEMS } from "./navigation";
import { OfflineBanner } from "./OfflineBanner";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { WhatsNewDialog } from "./WhatsNewDialog";

/** Layout for every signed-in page: sidebar, top bar, global dialogs and shortcuts. */
export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { sidebarCollapsed } = usePreferences();
  // The drawer is open only for the page it was opened on, so navigating closes it.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [feedback, setFeedback] = useState(false);

  useHotkeys([
    { keys: "mod+k", handler: () => setPalette(true), allowInInputs: true },
    { keys: "?", handler: () => setShortcuts(true) },
    ...NAV_ITEMS.filter((i) => i.shortcut).map((i) => ({ keys: i.shortcut!, handler: () => navigate(i.to) })),
  ]);

  return (
    <PageMetaProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className={`app-shell${sidebarCollapsed ? " app-shell--collapsed" : ""}`}>
        <Sidebar mobileOpen={drawerPath === location.pathname} onMobileClose={() => setDrawerPath(null)} />
        <div className="app-column">
          <TopBar
            onOpenMenu={() => setDrawerPath(location.pathname)}
            onOpenPalette={() => setPalette(true)}
            onShowShortcuts={() => setShortcuts(true)}
            onFeedback={() => setFeedback(true)}
          />
          <OfflineBanner />
          <main id="main" className="app-main" tabIndex={-1}>
            <ErrorBoundary resetKey={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </main>
        </div>
      </div>
      {palette && <CommandPalette open onClose={() => setPalette(false)} />}
      <ShortcutsDialog open={shortcuts} onClose={() => setShortcuts(false)} />
      <FeedbackDialog open={feedback} onClose={() => setFeedback(false)} />
      <WhatsNewDialog />
      <ConsentBanner />
    </PageMetaProvider>
  );
}
