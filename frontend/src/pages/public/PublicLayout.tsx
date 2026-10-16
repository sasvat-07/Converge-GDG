import { Link, Outlet } from "react-router-dom";
import { PageMetaProvider } from "../../context/PageMetaProvider";
import { useSession } from "../../auth/session";

/** Header and footer for pages anyone can read (landing, help, guidelines, privacy). */
export function PublicLayout() {
  const { status } = useSession();
  return (
    <PageMetaProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="public-shell">
        <header className="public-header">
          <Link to="/" className="topbar-brand">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>Converge</span>
          </Link>
          <nav aria-label="Site" className="public-nav">
            <Link to="/help">How it works</Link>
            {status === "authenticated" ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Open Converge
              </Link>
            ) : (
              <>
                <Link to="/login">Sign in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </header>
        <main id="main" className="public-main" tabIndex={-1}>
          <Outlet />
        </main>
        <PublicFooter />
      </div>
    </PageMetaProvider>
  );
}

export function PublicFooter() {
  return (
    <footer className="footer-links public-footer">
      <Link to="/help">Help</Link>
      <span className="footer-dot" aria-hidden="true" />
      <Link to="/guidelines">Community guidelines</Link>
      <span className="footer-dot" aria-hidden="true" />
      <Link to="/privacy">Privacy</Link>
    </footer>
  );
}
