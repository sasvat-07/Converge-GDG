import { ArrowLeft, Calendar, ExternalLink, GitBranch, Globe, Lock } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { isApiError } from "../../../api/http";
import { useProject, useTaxonomy } from "../../../api/queries";
import { Avatar } from "../../../components/Avatar";
import { PageHeader } from "../../../components/PageHeader";
import { DetailSkeleton } from "../../../components/Skeleton";
import { EmptyState, ErrorState } from "../../../components/States";
import { StatusBadge } from "../../../components/StatusBadge";
import { formatDate } from "../../../lib/format";

export function ProjectLayout() {
  const { id } = useParams();
  const projectId = Number(id);
  const navigate = useNavigate();
  const query = useProject(Number.isFinite(projectId) ? projectId : 0);
  const { data: taxonomy } = useTaxonomy();

  if (!Number.isFinite(projectId) || (query.isError && isApiError(query.error) && query.error.status === 404)) {
    return (
      <div className="page-container">
        <EmptyState
          icon={<Lock />}
          title="Project not found"
          action={
            <Link to="/explore" className="btn btn-primary">
              Explore projects
            </Link>
          }
        >
          It may have been removed, or it's private and you're not on the team.
        </EmptyState>
      </div>
    );
  }
  if (query.isPending) return <DetailSkeleton />;
  if (query.isError) {
    return (
      <div className="page-container">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const project = query.data;
  const isOwner = project.viewerRole === "OWNER";
  const typeLabel = taxonomy?.projectTypes.find((t) => t.value === project.type)?.label ?? project.type;
  const tabs = [
    { to: "", label: "Overview", end: true },
    { to: "team", label: `Team (${project.members.length})` },
    ...(isOwner && project.status === "ACTIVE" ? [{ to: "suggestions", label: "Find teammates" }] : []),
    ...(isOwner ? [{ to: "settings", label: "Settings" }] : []),
  ];

  return (
    <div className="page-container">
      <button className="btn btn-ghost btn-sm detail-back-btn" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} aria-hidden="true" /> Back
      </button>
      <div className="project-detail-header">
        <PageHeader
          title={project.title}
          breadcrumbs={[{ label: project.viewerRole === "NONE" ? "Explore" : "My projects", to: project.viewerRole === "NONE" ? "/explore" : "/projects/mine" }]}
          subtitle={
            <span className="project-detail-owner">
              {project.owner && (
                <>
                  <Avatar name={project.owner.name} color={project.owner.avatarColor} size="xs" />
                  <span>
                    Owned by <Link to={`/u/${project.owner.userId}`}>{project.owner.name}</Link>
                  </span>
                </>
              )}
            </span>
          }
          actions={
            <div className="project-detail-badges">
              <StatusBadge status={project.status} />
              <span className="badge badge-accent">{typeLabel}</span>
              <span className="badge badge-info">
                {project.visibility === "PUBLIC" ? <Globe size={12} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}
                {project.visibility === "PUBLIC" ? "Public" : "Private"}
              </span>
              {project.viewerRole === "INVITED" && <span className="badge badge-warning">You're invited</span>}
            </div>
          }
        />
        <div className="project-detail-meta">
          <span className="project-card-meta">
            <Calendar size={14} aria-hidden="true" /> Created {formatDate(project.createdAt)}
          </span>
          {project.completedAt && (
            <span className="project-card-meta">Completed {formatDate(project.completedAt)}</span>
          )}
          {project.githubRepo && (
            <a href={project.githubRepo} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              <GitBranch size={14} aria-hidden="true" /> Repository <ExternalLink size={12} aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>

      <nav className="tabs tabs--underline" aria-label="Project sections">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `tab${isActive ? " active" : ""}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet context={{ project }} />
    </div>
  );
}
