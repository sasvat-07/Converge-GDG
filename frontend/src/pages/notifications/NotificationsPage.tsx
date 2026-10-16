import { Check, Inbox, Star, UserPlus, X } from "lucide-react";
import { Link } from "react-router-dom";
import { errorMessage } from "../../api/http";
import { useAnswerRequest, useIncoming } from "../../api/queries";
import type { RequestStatus, RequestType, RequestView } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { PageHeader } from "../../components/PageHeader";
import { Pagination } from "../../components/Pagination";
import { ListSkeleton } from "../../components/Skeleton";
import { EmptyState, ErrorState } from "../../components/States";
import { useToast } from "../../context/toast";
import { formatRelative } from "../../lib/format";
import { requestTitle } from "../../lib/requests";
import { useUrlState } from "../../lib/useUrlState";

const TYPE_TABS = [
  { value: "", label: "All" },
  { value: "INVITE", label: "Invitations" },
  { value: "RATING", label: "Ratings" },
] as const;

const STATUS_LABEL: Record<RequestStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "badge-warning" },
  ACCEPTED: { label: "Accepted", className: "badge-success" },
  DECLINED: { label: "Declined", className: "badge-neutral" },
  CANCELLED: { label: "Withdrawn", className: "badge-neutral" },
  DONE: { label: "Done", className: "badge-success" },
};

function RequestCard({ request: r }: { request: RequestView }) {
  const answer = useAnswerRequest();
  const { addToast } = useToast();
  const respond = (accept: boolean) =>
    answer.mutate(
      { id: r.id, accept },
      {
        onSuccess: () =>
          addToast(
            accept ? `You joined ${r.project.title}` : r.type === "RATING" ? "Dismissed" : "Invitation declined",
            accept ? "success" : "info",
          ),
        onError: (e) => addToast(errorMessage(e), "error"),
      },
    );
  const who = r.type === "RATING" ? r.ratee : r.requester;
  return (
    <li className="notification-card">
      <div className={`notification-icon ${r.type === "RATING" ? "rating" : "join"}`} aria-hidden="true">
        {r.type === "RATING" ? <Star /> : <UserPlus />}
      </div>
      <div className="notification-body">
        <h3>
          <Link to={`/projects/${r.project.id}`}>{requestTitle(r)}</Link>
        </h3>
        {r.message && <p className="invite-message">“{r.message}”</p>}
        {r.type === "RATING" && r.status === "PENDING" && (
          <p className="form-hint">Peer ratings are coming soon. You can dismiss this for now.</p>
        )}
        <span className="time">
          {who && <Avatar name={who.name} color={who.avatarColor} size="xs" />} {formatRelative(r.createdAt)}
        </span>
      </div>
      {r.status === "PENDING" ? (
        <div className="notification-actions">
          {r.type !== "RATING" && (
            <button className="btn btn-success btn-sm" onClick={() => respond(true)} disabled={answer.isPending}>
              <Check size={14} aria-hidden="true" /> Accept
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => respond(false)} disabled={answer.isPending}>
            <X size={14} aria-hidden="true" /> {r.type === "RATING" ? "Dismiss" : "Decline"}
          </button>
        </div>
      ) : (
        <span className={`badge ${STATUS_LABEL[r.status].className}`}>{STATUS_LABEL[r.status].label}</span>
      )}
    </li>
  );
}

export function NotificationsPage() {
  const [filters, setFilters] = useUrlState({ type: "", view: "pending", page: "0" });
  const page = Number(filters.page) || 0;
  const query = useIncoming({
    type: (filters.type || undefined) as RequestType | undefined,
    status: filters.view === "pending" ? "PENDING" : undefined,
    page,
    size: 20,
  });

  return (
    <div className="page-container page-container--narrow">
      <PageHeader title="Notifications" subtitle="Invitations and other requests waiting for you." />
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Type">
          {TYPE_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`tab${filters.type === t.value ? " active" : ""}`}
              aria-pressed={filters.type === t.value}
              onClick={() => setFilters({ type: t.value })}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="tabs" role="group" aria-label="Show">
          {[
            ["pending", "Waiting"],
            ["all", "History"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`tab${filters.view === value ? " active" : ""}`}
              aria-pressed={filters.view === value}
              onClick={() => setFilters({ view: value })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {query.isPending ? (
        <ListSkeleton label="Loading notifications…" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data.content.length === 0 ? (
        <EmptyState icon={<Inbox />} title={filters.view === "pending" ? "You're all caught up" : "No notifications yet"}>
          Invitations to join projects will appear here.
        </EmptyState>
      ) : (
        <>
          <ul className="notification-list">
            {query.data.content.map((r) => (
              <RequestCard key={r.id} request={r} />
            ))}
          </ul>
          <Pagination page={page} totalPages={query.data.totalPages} onChange={(n) => setFilters({ page: String(n) })} />
        </>
      )}
    </div>
  );
}
