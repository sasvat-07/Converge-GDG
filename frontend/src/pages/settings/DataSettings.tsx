import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { meApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import { useMe, useSession } from "../../auth/session";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { SettingsCard } from "../../components/SettingsCard";
import { useToast } from "../../context/toast";

export function DataSettings() {
  const me = useMe();
  const { signOut } = useSession();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const exportData = async () => {
    setExporting(true);
    try {
      await meApi.exportData();
    } catch (e) {
      addToast(errorMessage(e), "error");
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await meApi.deleteAccount(typed);
      // Leave the signed-in area first (committed synchronously, not as a transition), so the
      // auth guard doesn't re-render the old page signed out and bounce us to /login.
      await navigate("/", { replace: true, flushSync: true });
      signOut("deleted");
      addToast("Your account has been deleted.", "info");
    } catch (e) {
      addToast(errorMessage(e), "error");
      setDeleting(false);
    }
  };

  return (
    <>
      <SettingsCard title="Download your data" description="A ZIP with your account, profile, parsed resume, settings, projects and invitations, plus your resume PDF.">
        <button type="button" className="btn btn-secondary" onClick={exportData} disabled={exporting}>
          {exporting ? <span className="spinner spinner-inline" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
          {exporting ? "Preparing…" : "Download my data"}
        </button>
      </SettingsCard>
      <section className="card settings-card danger-zone" aria-labelledby="delete-title">
        <h2 id="delete-title">Delete account</h2>
        <p>
          This permanently deletes your profile, resume, settings and invitations, and tells the matching service to
          forget you. Projects you own that have other members are handed to the member who joined first; projects
          with no one else are deleted.
        </p>
        <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
          <Trash2 size={16} aria-hidden="true" /> Delete my account
        </button>
      </section>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete your account?"
        description="This can't be undone."
        confirmLabel="Delete account"
        tone="danger"
        busy={deleting}
        confirmDisabled={typed.trim().toLowerCase() !== me.user.email.toLowerCase()}
        onCancel={() => {
          setConfirmOpen(false);
          setTyped("");
        }}
        onConfirm={deleteAccount}
      >
        <label className="form-label" htmlFor="confirm-email">
          Type <strong>{me.user.email}</strong> to confirm
        </label>
        <input
          id="confirm-email"
          className="form-input"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
      </ConfirmDialog>
    </>
  );
}
