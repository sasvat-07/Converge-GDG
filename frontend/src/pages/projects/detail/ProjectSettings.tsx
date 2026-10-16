import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { errorMessage } from "../../../api/http";
import { useCompleteProject } from "../../../api/queries";
import { ConfirmDialog } from "../../../components/ConfirmDialog";
import { useToast } from "../../../context/toast";
import { plural } from "../../../lib/format";
import { InviteByEmail } from "./InviteByEmail";
import { useProjectContext } from "./projectContext";

/** Owner-only project settings (SET-9). */
export function ProjectSettings() {
  const { project } = useProjectContext();
  const complete = useCompleteProject(project.id);
  const { addToast } = useToast();
  const [confirming, setConfirming] = useState(false);

  if (project.viewerRole !== "OWNER") return <Navigate to=".." replace />;
  const others = project.members.length - 1;

  return (
    <div className="settings-sections">
      {project.status === "ACTIVE" && (
        <section className="card settings-card">
          <InviteByEmail projectId={project.id} />
        </section>
      )}
      <section className="card settings-card danger-zone" aria-labelledby="danger-title">
        <h2 id="danger-title">Finish the project</h2>
        {project.status === "ACTIVE" ? (
          <>
            <p>
              Marking the project as completed closes it to new members and counts it in everyone's track record.
              {others > 0 && ` Your ${plural(others, "teammate")} will be asked to rate each other.`} This can't be
              undone.
            </p>
            <button type="button" className="btn btn-success" onClick={() => setConfirming(true)}>
              <CheckCircle2 size={16} aria-hidden="true" /> Mark as completed
            </button>
          </>
        ) : (
          <p>This project was marked as {project.status.toLowerCase()}.</p>
        )}
      </section>
      <ConfirmDialog
        open={confirming}
        title="Mark this project as completed?"
        description="It will close to new members and can't be reopened."
        confirmLabel="Mark as completed"
        busy={complete.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          complete.mutate(undefined, {
            onSuccess: () => {
              setConfirming(false);
              addToast("Project completed. Nice work!", "success");
            },
            onError: (e) => addToast(errorMessage(e), "error"),
          })
        }
      />
    </div>
  );
}
