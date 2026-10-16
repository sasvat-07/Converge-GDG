import { Archive, RefreshCw } from "lucide-react";
import { useState } from "react";
import { adminApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import { useAuditLog, useMlStatus, useResync } from "../../api/queries";
import { SettingsCard } from "../../components/SettingsCard";
import { ErrorState } from "../../components/States";
import { useToast } from "../../context/toast";
import { formatRelative } from "../../lib/format";

/** Admin tools (SET-8): matching-service health, bulk resume export, audit log. */
export function AdminSettings() {
  const ml = useMlStatus();
  const audit = useAuditLog();
  const resync = useResync();
  const { addToast } = useToast();
  const [exporting, setExporting] = useState(false);

  return (
    <>
      <SettingsCard title="Matching service" description="Profile and project changes are queued and delivered to the ML service in the background.">
        {ml.isError ? (
          <ErrorState error={ml.error} onRetry={() => void ml.refetch()} />
        ) : !ml.data ? (
          <p className="form-hint">Checking…</p>
        ) : (
          <dl className="kv-list">
            <div>
              <dt>Configured</dt>
              <dd>{ml.data.configured ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt>Reachable</dt>
              <dd>
                {ml.data.configured ? (
                  <span className={`badge ${ml.data.reachable ? "badge-success" : "badge-danger"}`}>
                    {ml.data.reachable ? "Online" : "Unreachable"}
                  </span>
                ) : (
                  <span className="badge badge-neutral">Not configured</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Waiting to sync</dt>
              <dd>{ml.data.pendingTasks}</dd>
            </div>
            <div>
              <dt>Retrying after errors</dt>
              <dd>{ml.data.failingTasks}</dd>
            </div>
            {ml.data.lastError && (
              <div>
                <dt>Last error</dt>
                <dd className="kv-error">{ml.data.lastError}</dd>
              </div>
            )}
          </dl>
        )}
        <div className="action-row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void ml.refetch()}>
            <RefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={resync.isPending}
            onClick={() =>
              resync.mutate(undefined, {
                onSuccess: (r) => addToast(`Queued ${r.resumes} resumes and ${r.projects} projects`, "success"),
                onError: (e) => addToast(errorMessage(e), "error"),
              })
            }
          >
            Resync everything
          </button>
        </div>
      </SettingsCard>
      <SettingsCard title="Resume export" description="Downloads every uploaded resume as one ZIP. This is recorded in the audit log.">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={exporting}
          onClick={async () => {
            setExporting(true);
            try {
              await adminApi.exportResumes();
            } catch (e) {
              addToast(errorMessage(e), "error");
            } finally {
              setExporting(false);
            }
          }}
        >
          <Archive size={16} aria-hidden="true" /> {exporting ? "Preparing…" : "Download all resumes"}
        </button>
      </SettingsCard>
      <SettingsCard title="Audit log" description="The 50 most recent sensitive actions.">
        {audit.data && audit.data.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Action</th>
                <th scope="col">By</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {audit.data.map((e) => (
                <tr key={e.id}>
                  <td>{formatRelative(e.createdAt)}</td>
                  <td>
                    <code>{e.action}</code>
                  </td>
                  <td>{e.actorId ? `#${e.actorId}` : "system"}</td>
                  <td>
                    <code>{e.details}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="form-hint">{audit.isPending ? "Loading…" : "No entries yet."}</p>
        )}
      </SettingsCard>
    </>
  );
}
