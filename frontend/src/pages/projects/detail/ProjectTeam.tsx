import { Crown } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "../../../components/Avatar";
import { formatDate } from "../../../lib/format";
import { InviteByEmail } from "./InviteByEmail";
import { useProjectContext } from "./projectContext";

export function ProjectTeam() {
  const { project } = useProjectContext();
  const canInvite = project.viewerRole === "OWNER" && project.status === "ACTIVE";
  return (
    <div className="project-detail-body">
      <section className="profile-section">
        <h2 className="section-title">Members</h2>
        <ul className="team-list">
          {project.members.map((m) => (
            <li key={m.userId}>
              <Link to={`/u/${m.userId}`} className="team-member">
                <Avatar name={m.name} color={m.avatarColor} size="md" />
                <div className="team-member-info">
                  <div className="name">
                    {m.name ?? "Member"}
                    {m.role === "OWNER" && (
                      <span className="badge badge-accent team-owner-badge">
                        <Crown size={11} aria-hidden="true" /> Owner
                      </span>
                    )}
                  </div>
                  <div className="detail">
                    {[m.department, m.year].filter(Boolean).join(" · ") || `Joined ${formatDate(m.joinedAt)}`}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {canInvite && (
        <section className="profile-section">
          <InviteByEmail projectId={project.id} />
        </section>
      )}
    </div>
  );
}
