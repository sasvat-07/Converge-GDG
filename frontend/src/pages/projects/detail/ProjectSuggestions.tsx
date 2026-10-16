import { CheckCircle2, GraduationCap, Sparkles, UserPlus, Zap } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { errorMessage, isApiError } from "../../../api/http";
import { useInvite, useSuggestions } from "../../../api/queries";
import type { Suggestion } from "../../../api/types";
import { Avatar } from "../../../components/Avatar";
import { Dialog } from "../../../components/Dialog";
import { ScoreBar } from "../../../components/ScoreBar";
import { ErrorState } from "../../../components/States";
import { useToast } from "../../../context/toast";
import { percent } from "../../../lib/format";
import { useProjectContext } from "./projectContext";

export function ProjectSuggestions() {
  const { project } = useProjectContext();
  const [requested, setRequested] = useState(false);
  const query = useSuggestions(project.id, requested);
  const invite = useInvite(project.id);
  const { addToast } = useToast();
  const [invited, setInvited] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<Suggestion | null>(null);

  if (project.viewerRole !== "OWNER" || project.status !== "ACTIVE") return <Navigate to=".." replace />;

  const sendInvite = (s: Suggestion) =>
    invite.mutate(
      { userId: s.userId },
      {
        onSuccess: () => {
          setInvited((prev) => new Set(prev).add(s.userId));
          addToast(`Invitation sent to ${s.name ?? "them"}`, "success");
        },
        onError: (e) => addToast(errorMessage(e), "error"),
      },
    );

  if (!requested) {
    return (
      <div className="find-teammates-cta">
        <div className="find-teammates-cta-icon" aria-hidden="true">
          <Sparkles size={28} />
        </div>
        <h2>Find teammates</h2>
        <p>
          We compare your project with every member's skills and experience, and look at their track record on
          Converge. People already on your team or invited are left out.
        </p>
        <button className="find-teammates-btn" onClick={() => setRequested(true)}>
          <Zap size={20} aria-hidden="true" /> Show suggestions
        </button>
      </div>
    );
  }

  if (query.isPending) {
    return (
      <div className="suggestions-loading" role="status">
        <span className="spinner" aria-hidden="true" /> Comparing candidates…
      </div>
    );
  }

  if (query.isError) {
    const notReady = isApiError(query.error) && query.error.code === "project_not_indexed";
    return (
      <ErrorState
        error={query.error}
        title={notReady ? "Still preparing your project" : "Suggestions are unavailable"}
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (query.data.length === 0) {
    return (
      <div className="find-teammates-cta find-teammates-cta--compact">
        <p className="detail-empty-note">
          No matching members right now. Try adding more required skills or a fuller description, or invite people
          you know from the Team tab.
        </p>
      </div>
    );
  }

  return (
    <section className="suggestions-section" aria-labelledby="suggestions-title">
      <div className="suggestions-section-header">
        <h2 id="suggestions-title">
          Suggested teammates <span className="suggestions-count">({query.data.length})</span>
        </h2>
        {invited.size > 0 && (
          <span className="suggestion-invited-badge">
            <CheckCircle2 size={14} aria-hidden="true" /> {invited.size} invited
          </span>
        )}
      </div>
      <ul className="suggestions-grid-lg">
        {query.data.map((s) => (
          <li key={s.userId} className={`suggestion-card-lg${invited.has(s.userId) ? " suggestion-card--invited" : ""}`}>
            <div className="suggestion-card-header">
              <Avatar name={s.name} color={s.avatarColor} size="lg" />
              <div className="suggestion-info">
                <h3 className="suggestion-name-lg">{s.name ?? "Member"}</h3>
                <span className="suggestion-email">{[s.department, s.year].filter(Boolean).join(" · ")}</span>
              </div>
              <span className="suggestion-match" aria-label={`${percent(s.finalScore)} match`}>
                {percent(s.finalScore)}
              </span>
            </div>
            {s.matchedSkills.length > 0 && (
              <p className="suggestion-skills">
                <strong>Has:</strong> {s.matchedSkills.join(", ")}
              </p>
            )}
            <div className="suggestion-card-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(s)}>
                Details
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={invited.has(s.userId) || invite.isPending}
                onClick={() => sendInvite(s)}
              >
                {invited.has(s.userId) ? (
                  <>
                    <CheckCircle2 size={14} aria-hidden="true" /> Invited
                  </>
                ) : (
                  <>
                    <UserPlus size={14} aria-hidden="true" /> Invite
                  </>
                )}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Dialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Candidate"}
        description={selected ? [selected.department, selected.institution, selected.year].filter(Boolean).join(" · ") : undefined}
        footer={
          selected && (
            <>
              <Link to={`/u/${selected.userId}`} className="btn btn-ghost">
                View profile
              </Link>
              <button
                type="button"
                className="btn btn-primary"
                disabled={invited.has(selected.userId) || invite.isPending}
                onClick={() => sendInvite(selected)}
              >
                {invited.has(selected.userId) ? "Invitation sent" : "Invite to project"}
              </button>
            </>
          )
        }
      >
        {selected && (
          <div className="candidate-details">
            <div className="suggestion-scores">
              <ScoreBar label="Overall match" value={selected.finalScore} tone="accent" />
              <ScoreBar label="Skills & experience" value={selected.capabilityScore} tone="success" />
              {selected.newMember ? (
                <p className="form-hint">
                  <GraduationCap size={14} aria-hidden="true" /> New on Converge: no completed projects or ratings yet.
                </p>
              ) : (
                <ScoreBar label="Track record" value={selected.trustScore} tone="info" />
              )}
            </div>
            {selected.matchedSkills.length > 0 && (
              <>
                <h3 className="profile-subsection-label">Skills you asked for that they have</h3>
                <ul className="tag-list">
                  {selected.matchedSkills.map((t) => (
                    <li key={t} className="tag tag-success">
                      {t}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {selected.missingSkills.length > 0 && (
              <>
                <h3 className="profile-subsection-label">Not on their profile</h3>
                <ul className="tag-list">
                  {selected.missingSkills.map((t) => (
                    <li key={t} className="tag">
                      {t}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {selected.availability && (
              <p className="form-hint">Availability: {selected.availability.toLowerCase()}</p>
            )}
          </div>
        )}
      </Dialog>
    </section>
  );
}
