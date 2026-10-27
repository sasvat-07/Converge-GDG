import { Bell, Check, Star, UserPlus, X } from "lucide-react";
import { Link } from "react-router-dom";
import { errorMessage } from "../api/http";
import { useAnswerRequest, useIncoming, useRequestSummary } from "../api/queries";
import type { RequestView } from "../api/types";
import { requestTitle } from "../lib/requests";
import { useToast } from "../context/toast";
import { formatRelative } from "../lib/format";
import { useDisclosure } from "../lib/useDisclosure";

/** Bell with the latest pending items and inline Accept / Decline (UX-14). */
export function NotificationsPopover() {
  const { open, toggle, close, containerRef, triggerRef } = useDisclosure();
  const { data: summary } = useRequestSummary();
  const { data, isLoading } = useIncoming({ status: "PENDING", size: 5 });
  const answer = useAnswerRequest();
  const { addToast } = useToast();
  const pending = summary?.total ?? 0;

  const respond = (r: RequestView, accept: boolean) =>
    answer.mutate(
      { id: r.id, accept },
      {
        onSuccess: () => addToast(accept ? `You joined ${r.project.title}` : "Dismissed", accept ? "success" : "info"),
        onError: (e) => addToast(errorMessage(e), "error"),
      },
    );

  return (
    <div className="menu" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-ghost btn-icon topbar-icon-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        aria-label={pending ? `Notifications, ${pending} pending` : "Notifications"}
      >
        <Bell size={18} />
        {pending > 0 && <span className="topbar-dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="menu-panel popover-panel" role="dialog" aria-label="Notifications">
          <div className="popover-header">
            <strong>Notifications</strong>
            <Link to="/notifications" onClick={() => close(false)}>
              View all
            </Link>
          </div>
          {isLoading ? (
            <p className="popover-empty">Loading…</p>
          ) : !data?.content.length ? (
            <p className="popover-empty">You're all caught up.</p>
          ) : (
            <ul className="popover-list">
              {data.content.map((r) => (
                <li key={r.id} className="popover-item">
                  <span className={`notification-icon ${r.type === "RATING" ? "rating" : "join"}`} aria-hidden="true">
                    {r.type === "RATING" ? <Star size={16} /> : <UserPlus size={16} />}
                  </span>
                  <div className="popover-item-body">
                    <p>{requestTitle(r)}</p>
                    <span className="time">{formatRelative(r.createdAt)}</span>
                    {r.status === "PENDING" && (
                      <div className="popover-item-actions">
                        {r.type !== "RATING" && (
                          <button type="button" className="btn btn-success btn-sm" onClick={() => respond(r, true)}>
                            <Check size={14} aria-hidden="true" /> Accept
                          </button>
                        )}
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => respond(r, false)}>
                          <X size={14} aria-hidden="true" /> {r.type === "RATING" ? "Dismiss" : "Decline"}
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
