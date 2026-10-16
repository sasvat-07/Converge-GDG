import { FolderGit2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useMyProjects } from "../../api/queries";
import type { ProjectStatus } from "../../api/types";
import { PageHeader } from "../../components/PageHeader";
import { Pagination } from "../../components/Pagination";
import { ProjectCard } from "../../components/ProjectCard";
import { ProjectGridSkeleton } from "../../components/Skeleton";
import { EmptyState, ErrorState } from "../../components/States";
import { useUrlState } from "../../lib/useUrlState";

const TABS = [
  { value: "", label: "All" },
  { value: "OWNER", label: "I own" },
  { value: "MEMBER", label: "I'm a member" },
] as const;

export function MyProjectsPage() {
  const [filters, setFilters] = useUrlState({ role: "", status: "", page: "0" });
  const page = Number(filters.page) || 0;
  const query = useMyProjects({
    role: (filters.role || undefined) as "OWNER" | "MEMBER" | undefined,
    status: (filters.status || undefined) as ProjectStatus | undefined,
    page,
    size: 12,
  });

  return (
    <div className="page-container">
      <PageHeader
        title="My projects"
        subtitle="Projects you own or belong to."
        actions={
          <Link to="/projects/new" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" /> New project
          </Link>
        }
      />
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Show">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`tab${filters.role === t.value ? " active" : ""}`}
              aria-pressed={filters.role === t.value}
              onClick={() => setFilters({ role: t.value })}
            >
              {t.label}
            </button>
          ))}
        </div>
        <label className="toolbar-select">
          <span className="sr-only">Status</span>
          <select className="form-select" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}>
            <option value="">Any status</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
      </div>
      {query.isPending ? (
        <ProjectGridSkeleton />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data.content.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 />}
          title="Nothing here yet"
          action={
            <Link to="/projects/new" className="btn btn-primary">
              <Plus size={16} aria-hidden="true" /> Create a project
            </Link>
          }
        >
          {filters.role || filters.status ? "No projects match this filter." : "Create a project, or accept an invitation to join one."}
        </EmptyState>
      ) : (
        <>
          <div className="projects-grid">
            {query.data.content.map((p, i) => (
              <ProjectCard key={p.id} project={p} index={i} />
            ))}
          </div>
          <Pagination page={page} totalPages={query.data.totalPages} onChange={(n) => setFilters({ page: String(n) })} />
        </>
      )}
    </div>
  );
}
