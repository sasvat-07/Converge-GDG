import { CheckCircle2, FileText, Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import type { ProfileView } from "../api/types";
import { useReparseResume } from "../api/queries";
import { useToast } from "../context/toast";
import { errorMessage } from "../api/http";
import { formatRelative } from "../lib/format";

/** Where the member's resume parse stands, with the next useful action. */
export function ParseStatusBanner({ profile, compact = false }: { profile: ProfileView; compact?: boolean }) {
  const reparse = useReparseResume();
  const { addToast } = useToast();

  const retry = () =>
    reparse.mutate(undefined, { onError: (e) => addToast(errorMessage(e), "error") });

  switch (profile.parseStatus) {
    case "NONE":
      return compact ? null : (
        <div className="status-banner status-banner--info" role="status">
          <FileText size={18} aria-hidden="true" />
          <div>
            <strong>No resume yet.</strong> Upload one so we can suggest you for projects.
          </div>
          {!compact && (
            <Link to="/settings/resume" className="btn btn-primary btn-sm">
              Upload resume
            </Link>
          )}
        </div>
      );
    case "PENDING":
      return (
        <div className="status-banner status-banner--info" role="status">
          <Loader2 size={18} className="spin" aria-hidden="true" />
          <div>
            <strong>Reading your resume…</strong> This usually takes under a minute. You can keep using Converge.
          </div>
        </div>
      );
    case "FAILED":
      return (
        <div className="status-banner status-banner--warning" role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <div>
            <strong>We couldn't read your resume.</strong> {profile.parseError}
          </div>
          <div className="status-banner-actions">
            {profile.resumeFile && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={retry} disabled={reparse.isPending}>
                <RefreshCw size={14} aria-hidden="true" /> Try again
              </button>
            )}
            {!compact && (
              <Link to="/settings/resume" className="btn btn-ghost btn-sm">
                Add skills by hand
              </Link>
            )}
          </div>
        </div>
      );
    case "PARSED":
      return compact ? null : (
        <div className="status-banner status-banner--success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>
            <strong>Resume read</strong> {formatRelative(profile.parsedAt)}. Check the skills we found are right.
          </div>
        </div>
      );
  }
}
