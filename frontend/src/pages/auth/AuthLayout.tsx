import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageMetaProvider } from "../../context/PageMetaProvider";
import { Wordmark } from "../public/PublicLayout";
import { useReveal, type Chapter } from "../public/chapters";
import { PhotoStrip } from "../public/PhotoStrip";

interface AuthLayoutProps {
  /** The colour field on the statement side. */
  chapter: Chapter;
  /** Two short lines, pale over dark. */
  statement: [string, string];
  /** The other way in, as a button in the field's top corner. */
  alternative: { to: string; label: string };
  wide?: boolean;
  children: ReactNode;
}

/** The split stage: a colour field with one statement, and the form on charcoal. */
export function AuthLayout({ chapter, statement, alternative, wide = false, children }: AuthLayoutProps) {
  const ref = useReveal<HTMLElement>();
  return (
    <PageMetaProvider>
      <div className="auth-stage">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <aside ref={ref} className="auth-field" data-chapter={chapter}>
          <header className="auth-field-top">
            <Wordmark />
            <Link to={alternative.to} className="poster-btn">
              {alternative.label}
            </Link>
          </header>
          <p className="auth-statement">
            <span style={{ "--i": 0 } as CSSProperties}>{statement[0]}</span>
            <span className="line--dark" style={{ "--i": 1 } as CSSProperties}>
              {statement[1]}
            </span>
          </p>
          <PhotoStrip label="The kinds of project people team up for on Converge" />
        </aside>
        <main className="auth-side" id="main" tabIndex={-1}>
          <div className={`auth-card${wide ? " auth-card--wide" : ""}`}>{children}</div>
          <nav className="auth-links" aria-label="More">
            <Link to="/help">How it works</Link>
            <Link to="/guidelines">Community guidelines</Link>
            <Link to="/privacy">Privacy</Link>
          </nav>
        </main>
      </div>
    </PageMetaProvider>
  );
}
