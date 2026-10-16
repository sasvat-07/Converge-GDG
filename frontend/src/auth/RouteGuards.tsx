import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ErrorState, Spinner } from "../components/States";
import { useSession } from "./session";

/** Signed-in routes. Remembers where you were going so sign-in can send you back. */
export function RequireAuth() {
  const { status, loadError, retry } = useSession();
  const location = useLocation();
  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (status === "loading") return <Spinner label="Loading your account…" />;
  if (status === "error") {
    return (
      <div className="page-container">
        <ErrorState error={loadError} onRetry={retry} title="Couldn't load your account" />
      </div>
    );
  }
  return <Outlet />;
}

export function RequireAdmin() {
  const { isAdmin } = useSession();
  return isAdmin ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

/**
 * Sign-in pages: signed-in visitors go to the app. New accounts without a resume go to
 * onboarding (this also runs right after sign-up, so it must agree with nextPathAfterAuth).
 */
export function RedirectIfSignedIn() {
  const { status, me } = useSession();
  const location = useLocation();
  if (status === "authenticated" && me) {
    const from = (location.state as { from?: string } | null)?.from;
    const target = me.profile.parseStatus === "NONE" ? "/onboarding" : (from ?? "/dashboard");
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
