import { ArrowRight, Bell, CheckCircle2, Compass, FolderGit2, Plus, Rocket } from "lucide-react";
import { Link } from "react-router-dom";
import { useIncoming, useMyProjects, useRequestSummary } from "../../api/queries";
import { useMe } from "../../auth/session";
import { PageHeader } from "../../components/PageHeader";
import { ParseStatusBanner } from "../../components/ParseStatus";
import { ProjectCard } from "../../components/ProjectCard";
import { ProjectGridSkeleton } from "../../components/Skeleton";
import { EmptyState, ErrorState } from "../../components/States";
import { formatRelative } from "../../lib/format";
import { requestTitle } from "../../lib/requests";
import { OnboardingChecklist } from "./OnboardingChecklist";

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function DashboardPage() {
  const me = useMe();
  const all = useMyProjects({ size: 6 });
  const active = useMyProjects({ status: "ACTIVE", size: 1 });
  const completed = useMyProjects({ status: "COMPLETED", size: 1 });
  const summary = useRequestSummary();
  const pending = useIncoming({ status: "PENDING", size: 3 });
  const firstName = me.profile.name?.split(" ")[0];

  const stats = [
    { icon: FolderGit2, tone: "accent", value: all.data?.totalElements, label: "Your projects", to: "/projects/mine" },
    { icon: Rocket, tone: "success", value: active.data?.totalElements, label: "Active", to: "/projects/mine?status=ACTIVE" },
    { icon: CheckCircle2, tone: "info", value: completed.data?.totalElements, label: "Completed", to: "/projects/mine?status=COMPLETED" },
    { icon: Bell, tone: "warning", value: summary.data?.total, label: "Waiting for you", to: "/notifications" },
  ] as const;

  return (
    <div className="page-container">
      <PageHeader
        title="Dashboard"
        heading={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        subtitle="Here's what's happening with your projects."
        actions={
          <>
            <Link to="/explore" className="btn btn-secondary">
              <Compass size={16} aria-hidden="true" /> Explore
            </Link>
            <Link to="/projects/new" className="btn btn-primary">
              <Plus size={16} aria-hidden="true" /> New project
            </Link>
          </>
        }
      />

      {me.profile.parseStatus !== "PARSED" && <ParseStatusBanner profile={me.profile} />}
      <OnboardingChecklist me={me} />

      <div className="stats-grid">
        {stats.map(({ icon: Icon, tone, value, label, to }) => (
          <Link key={label} to={to} className="stat-card stat-card-clickable">
            <div className={`stat-icon ${tone}`} aria-hidden="true">
              <Icon />
            </div>
            <div className="stat-content">
              <h4>{value ?? "–"}</h4>
              <p>{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {pending.data && pending.data.content.length > 0 && (
        <section className="card attention" aria-labelledby="attention-title">
          <div className="section-heading">
            <h2 id="attention-title">Needs your attention</h2>
            <Link to="/notifications" className="btn btn-ghost btn-sm">
              All notifications <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <ul className="attention-list">
            {pending.data.content.map((r) => (
              <li key={r.id}>
                <Link to="/notifications">{requestTitle(r)}</Link>
                <span className="form-hint">{formatRelative(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="section-heading">
        <h2>Your projects</h2>
        {(all.data?.totalElements ?? 0) > 0 && (
          <Link to="/projects/mine" className="btn btn-ghost btn-sm">
            View all <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
      {all.isPending ? (
        <ProjectGridSkeleton count={3} />
      ) : all.isError ? (
        <ErrorState error={all.error} onRetry={() => void all.refetch()} />
      ) : all.data.content.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 />}
          title="No projects yet"
          action={
            <div className="action-row">
              <Link to="/projects/new" className="btn btn-primary">
                <Plus size={16} aria-hidden="true" /> Create a project
              </Link>
              <Link to="/explore" className="btn btn-secondary">
                Find one to join
              </Link>
            </div>
          }
        >
          Start your own project, or explore what others are building.
        </EmptyState>
      ) : (
        <div className="projects-grid">
          {all.data.content.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
