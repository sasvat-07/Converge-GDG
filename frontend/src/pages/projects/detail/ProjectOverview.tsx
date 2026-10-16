import { Check, FileText, Globe2, Wrench, Zap } from "lucide-react";
import { errorMessage } from "../../../api/http";
import { useAnswerRequest, useIncoming } from "../../../api/queries";
import { useToast } from "../../../context/toast";
import { useProjectContext } from "./projectContext";

function TagSection({ icon, title, tags, tone }: { icon: React.ReactNode; title: string; tags: string[]; tone?: string }) {
  if (!tags.length) return null;
  return (
    <section className="profile-section">
      <h2 className="section-title">
        {icon} {title}
      </h2>
      <ul className="tag-list">
        {tags.map((t) => (
          <li key={t} className={`tag${tone ? ` ${tone}` : ""}`}>
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProjectOverview() {
  const { project } = useProjectContext();
  const invites = useIncoming({ status: "PENDING", type: "INVITE", size: 50 });
  const answer = useAnswerRequest();
  const { addToast } = useToast();
  const myInvite = invites.data?.content.find((r) => r.project.id === project.id);

  return (
    <div className="project-detail-body">
      <div>
        {myInvite && (
          <div className="status-banner status-banner--info" role="status">
            <div>
              <strong>{myInvite.requester?.name ?? "The owner"}</strong> invited you to join this project.
              {myInvite.message && <blockquote className="invite-message">{myInvite.message}</blockquote>}
            </div>
            <div className="status-banner-actions">
              <button
                type="button"
                className="btn btn-success btn-sm"
                disabled={answer.isPending}
                onClick={() =>
                  answer.mutate(
                    { id: myInvite.id, accept: true },
                    {
                      onSuccess: () => addToast("Welcome to the team!", "success"),
                      onError: (e) => addToast(errorMessage(e), "error"),
                    },
                  )
                }
              >
                <Check size={14} aria-hidden="true" /> Accept
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={answer.isPending}
                onClick={() => answer.mutate({ id: myInvite.id, accept: false })}
              >
                Decline
              </button>
            </div>
          </div>
        )}
        <section className="profile-section">
          <h2 className="section-title">
            <FileText size={18} aria-hidden="true" /> Description
          </h2>
          {project.description ? (
            <p className="detail-prose">{project.description}</p>
          ) : (
            <p className="detail-empty-note">No description yet.</p>
          )}
        </section>
      </div>
      <div>
        <TagSection icon={<Wrench size={18} aria-hidden="true" />} title="Required skills" tags={project.requiredSkills} />
        <TagSection icon={<Zap size={18} aria-hidden="true" />} title="Preferred technologies" tags={project.preferredTechnologies} tone="tag-info" />
        <TagSection icon={<Globe2 size={18} aria-hidden="true" />} title="Domains" tags={project.domains} tone="tag-warning" />
      </div>
    </div>
  );
}
