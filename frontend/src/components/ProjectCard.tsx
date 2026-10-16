import { Clock, Lock, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { ProjectSummary } from "../api/types";
import { useTaxonomy } from "../api/queries";
import { formatDate } from "../lib/format";
import { Avatar } from "./Avatar";
import { StatusBadge } from "./StatusBadge";

interface ProjectCardProps {
  project: ProjectSummary;
  index?: number;
  maxSkills?: number;
}

/** Project summary card; the whole card is one link to the project page. */
export function ProjectCard({ project: p, index = 0, maxSkills = 4 }: ProjectCardProps) {
  const { data: taxonomy } = useTaxonomy();
  const typeLabel = taxonomy?.projectTypes.find((t) => t.value === p.type)?.label ?? p.type;
  const visible = p.requiredSkills.slice(0, maxSkills);
  const hidden = p.requiredSkills.length - visible.length;

  return (
    <Link
      to={`/projects/${p.id}`}
      className="project-card"
      style={{ animationDelay: `${Math.min(index, 12) * 0.05}s` }}
    >
      <div className="project-card-header">
        <h3>{p.title}</h3>
        <StatusBadge status={p.status} />
      </div>
      {p.description && <p className="project-card-desc">{p.description}</p>}
      {visible.length > 0 && (
        <ul className="tag-list" aria-label="Required skills">
          {visible.map((s) => (
            <li key={s} className="tag">
              {s}
            </li>
          ))}
          {hidden > 0 && (
            <li className="tag tag-more" aria-label={`${hidden} more`}>
              +{hidden}
            </li>
          )}
        </ul>
      )}
      <div className="project-card-footer">
        <div className="project-card-meta">
          {p.owner && <Avatar name={p.owner.name} color={p.owner.avatarColor} size="xs" />}
          <span>{p.owner?.name ?? "Unknown"}</span>
          <span aria-hidden="true">·</span>
          <Users size={13} aria-hidden="true" />
          <span>{p.memberCount}</span>
          <span className="sr-only">members</span>
        </div>
        <div className="project-detail-badges">
          {p.visibility === "PRIVATE" && (
            <span className="badge badge-neutral">
              <Lock size={11} aria-hidden="true" /> Private
            </span>
          )}
          <span className="badge badge-accent">{typeLabel}</span>
        </div>
      </div>
      <div className="project-card-meta project-card-date">
        <Clock size={12} aria-hidden="true" />
        <time dateTime={p.createdAt}>{formatDate(p.createdAt)}</time>
      </div>
    </Link>
  );
}
