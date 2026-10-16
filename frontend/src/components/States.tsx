import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { errorMessage, isApiError } from "../api/http";

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="spinner-overlay" role="status">
      <div className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** A failed load with a retry button; offline failures say so explicitly. */
export function ErrorState({ error, onRetry, title }: { error: unknown; onRetry?: () => void; title?: string }) {
  const offline = isApiError(error) && error.code === "network_error";
  return (
    <div className="empty-state empty-state--error" role="alert">
      <span aria-hidden="true">{offline ? <WifiOff /> : <AlertTriangle />}</span>
      <h3>{title ?? (offline ? "You're offline" : "Couldn't load this")}</h3>
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}
