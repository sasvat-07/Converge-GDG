import { Compass, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { ExploreSort } from "../../api/endpoints";
import { useExplore, useTaxonomy } from "../../api/queries";
import type { ProjectStatus, ProjectType } from "../../api/types";
import { PageHeader } from "../../components/PageHeader";
import { Pagination } from "../../components/Pagination";
import { ProjectCard } from "../../components/ProjectCard";
import { ProjectGridSkeleton } from "../../components/Skeleton";
import { EmptyState, ErrorState } from "../../components/States";
import { useDebouncedValue } from "../../lib/hooks";
import { useUrlState } from "../../lib/useUrlState";

const PAGE_SIZE = 12;
const DEFAULTS = { q: "", type: "", skill: "", domain: "", status: "ACTIVE", sort: "NEWEST", page: "0" };

export function ExplorePage() {
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const { data: taxonomy } = useTaxonomy();
  const [search, setSearch] = useState(filters.q);
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  useEffect(() => {
    if (debouncedSearch !== filters.q) setFilters({ q: debouncedSearch });
  }, [debouncedSearch, filters.q, setFilters]);

  const page = Number(filters.page) || 0;
  const query = useExplore({
    q: filters.q || undefined,
    type: (filters.type || undefined) as ProjectType | undefined,
    skill: filters.skill || undefined,
    domain: filters.domain || undefined,
    status: filters.status as ProjectStatus,
    sort: filters.sort as ExploreSort,
    page,
    size: PAGE_SIZE,
  });

  const filtered = Boolean(filters.q || filters.type || filters.skill || filters.domain || filters.status !== "ACTIVE");
  const clear = () => {
    setSearch("");
    setFilters({ q: "", type: "", skill: "", domain: "", status: "ACTIVE" });
  };

  return (
    <div className="page-container">
      <PageHeader title="Explore projects" subtitle="Find projects that need your skills, or get ideas for your own." />

      <div className="search-bar">
        <Search aria-hidden="true" />
        <input
          type="search"
          placeholder="Search titles, descriptions and skills…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search projects"
        />
      </div>

      <div className="explore-filters" role="group" aria-label="Filters">
        <label>
          <span className="form-label">Type</span>
          <select className="form-select" value={filters.type} onChange={(e) => setFilters({ type: e.target.value })}>
            <option value="">All types</option>
            {taxonomy?.projectTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="form-label">Skill</span>
          <input
            className="form-input"
            placeholder="e.g. React"
            defaultValue={filters.skill}
            key={`skill-${filters.skill}`}
            onBlur={(e) => setFilters({ skill: e.target.value.trim() })}
            onKeyDown={(e) => e.key === "Enter" && setFilters({ skill: e.currentTarget.value.trim() })}
          />
        </label>
        <label>
          <span className="form-label">Domain</span>
          <input
            className="form-input"
            placeholder="e.g. Healthcare"
            defaultValue={filters.domain}
            key={`domain-${filters.domain}`}
            onBlur={(e) => setFilters({ domain: e.target.value.trim() })}
            onKeyDown={(e) => e.key === "Enter" && setFilters({ domain: e.currentTarget.value.trim() })}
          />
        </label>
        <label>
          <span className="form-label">Status</span>
          <select className="form-select" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}>
            <option value="ACTIVE">Looking for people</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </label>
        <label>
          <span className="form-label">Sort</span>
          <select className="form-select" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })}>
            <option value="NEWEST">Newest first</option>
            <option value="OLDEST">Oldest first</option>
            <option value="TITLE">Title A–Z</option>
          </select>
        </label>
        {filtered && (
          <button type="button" className="btn btn-ghost btn-sm explore-clear" onClick={clear}>
            <X size={14} aria-hidden="true" /> Clear filters
          </button>
        )}
      </div>

      {query.isPending ? (
        <ProjectGridSkeleton count={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data.content.length === 0 ? (
        <EmptyState
          icon={<Compass />}
          title="No projects found"
          action={
            filtered ? (
              <button className="btn btn-secondary" onClick={clear}>
                <X size={16} aria-hidden="true" /> Clear filters
              </button>
            ) : undefined
          }
        >
          {filtered ? "Nothing matches these filters." : "No public projects yet. Be the first to post one!"}
        </EmptyState>
      ) : (
        <>
          <p className="form-hint result-count" aria-live="polite">
            {query.data.totalElements} project{query.data.totalElements === 1 ? "" : "s"}
            {query.isFetching && " · updating…"}
          </p>
          <div className="projects-grid">
            {query.data.content.map((p, i) => (
              <ProjectCard key={p.id} project={p} index={i} maxSkills={5} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={query.data.totalPages}
            onChange={(next) => {
              setFilters({ page: String(next) });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
}
