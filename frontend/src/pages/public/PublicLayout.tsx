import type { CSSProperties } from "react";
import { Link, Outlet } from "react-router-dom";
import { useSession } from "../../auth/session";
import { PageMetaProvider } from "../../context/PageMetaProvider";
import { useChapterHeader, useReveal } from "./chapters";
import { IMAGE_CREDITS } from "./credits";

/** Wordmark: the four-kinds mark and the name. */
export function Wordmark() {
  return (
    <Link to="/" className="poster-wordmark">
      <img src="/favicon.svg" alt="" width={28} height={28} />
      <span>Converge</span>
    </Link>
  );
}

/** Pages anyone can read: landing, help, guidelines, privacy. */
export function PublicLayout() {
  const { status } = useSession();
  const [header, chapter] = useChapterHeader<HTMLElement>("hackathon");

  return (
    <PageMetaProvider>
      <div className="poster">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header ref={header} className="poster-header" data-chapter={chapter}>
          <Wordmark />
          <nav aria-label="Site" className="poster-nav">
            <Link to="/help" className="hide-sm">
              How it works
            </Link>
            {status === "authenticated" ? (
              <Link to="/dashboard" className="poster-btn">
                Open Converge
              </Link>
            ) : (
              <>
                <Link to="/login">Sign in</Link>
                <Link to="/register" className="poster-btn">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </header>
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
        <PosterFooter />
      </div>
    </PageMetaProvider>
  );
}

const BLOCKS: { letter: string; colour: string; height: string }[] = [
  { letter: "C", colour: "var(--kind-hackathon)", height: "100%" },
  { letter: "o", colour: "var(--kind-research)", height: "72%" },
  { letter: "n", colour: "var(--kind-startup)", height: "86%" },
  { letter: "v", colour: "var(--kind-open-source)", height: "64%" },
  { letter: "e", colour: "#ffffff", height: "92%" },
  { letter: "r", colour: "var(--kind-hackathon)", height: "60%" },
  { letter: "g", colour: "var(--kind-research)", height: "80%" },
  { letter: "e", colour: "var(--kind-startup)", height: "70%" },
];

/** The close: the name built from blocks in the four colours, then links and picture credits. */
export function PosterFooter() {
  const ref = useReveal<HTMLElement>();
  return (
    <footer ref={ref} className="poster-footer" data-chapter="charcoal">
      <div className="blockmark" role="img" aria-label="Converge">
        {BLOCKS.map((b, i) => (
          <span
            key={i}
            aria-hidden="true"
            style={{ "--b": b.colour, "--h": b.height, "--i": i } as CSSProperties}
          >
            {b.letter}
          </span>
        ))}
      </div>

      <div className="grid12 footer-cols">
        <nav className="footer-col" aria-labelledby="f-start">
          <h2 id="f-start">Start</h2>
          <ul>
            <li>
              <Link to="/register">Get started</Link>
            </li>
            <li>
              <Link to="/login">Sign in</Link>
            </li>
          </ul>
        </nav>
        <nav className="footer-col" aria-labelledby="f-read">
          <h2 id="f-read">Read</h2>
          <ul>
            <li>
              <Link to="/help">How it works</Link>
            </li>
            <li>
              <Link to="/guidelines">Community guidelines</Link>
            </li>
            <li>
              <Link to="/privacy">Privacy</Link>
            </li>
          </ul>
        </nav>
        <div className="footer-col">
          <h2>Made by</h2>
          <p>Students of the Google Developer Group on campus, for everyone on it.</p>
        </div>
        <div className="footer-credits">
          <h2>Pictures</h2>
          <ul>
            {IMAGE_CREDITS.map((c) => (
              <li key={c.file}>
                <a href={c.page} rel="noreferrer" target="_blank">
                  {c.title}
                </a>{" "}
                by {c.creator}, <a href={c.licenseUrl} rel="noreferrer" target="_blank">{c.license}</a>, via {c.via}.
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="footer-last">
        <span>© {new Date().getFullYear()} Converge. Open source under the MIT licence.</span>
        <a href="#main" className="poster-btn">
          Back to top
        </a>
      </div>
    </footer>
  );
}
