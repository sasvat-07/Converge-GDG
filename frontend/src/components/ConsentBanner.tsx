import { Link } from "react-router-dom";
import { setConsent, useConsent } from "../auth/consent";

/** Asks once before loading usage analytics; the choice can be changed in Settings → Privacy. */
export function ConsentBanner() {
  const consent = useConsent();
  if (consent !== null) return null;
  return (
    <div className="consent-banner" role="region" aria-label="Analytics consent">
      <p>
        Can we collect anonymous usage statistics (page views and performance) to improve Converge?{" "}
        <Link to="/privacy">Privacy notice</Link>
      </p>
      <div className="consent-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConsent("denied")}>
          No thanks
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setConsent("granted")}>
          Allow
        </button>
      </div>
    </div>
  );
}
