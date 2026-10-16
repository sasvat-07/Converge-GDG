import { Send } from "lucide-react";
import { useState } from "react";
import { errorMessage } from "../../../api/http";
import { useInvite } from "../../../api/queries";
import { useToast } from "../../../context/toast";

/** Owners can invite anyone they know by e-mail, independently of the matching service. */
export function InviteByEmail({ projectId }: { projectId: number }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const invite = useInvite(projectId);
  const { addToast } = useToast();

  return (
    <form
      className="invite-form"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
          setError("Enter a valid e-mail address");
          return;
        }
        invite.mutate(
          { email: email.trim(), message: message.trim() || undefined },
          {
            onSuccess: () => {
              addToast(`Invitation sent to ${email.trim()}`, "success");
              setEmail("");
              setMessage("");
            },
            onError: (err) => setError(errorMessage(err)),
          },
        );
      }}
      noValidate
    >
      <h3>Invite by e-mail</h3>
      <p className="form-hint">They need a Converge account. They'll see the invitation in their notifications.</p>
      <div className="form-group">
        <label className="form-label" htmlFor="invite-email">
          E-mail address
        </label>
        <input
          id="invite-email"
          type="email"
          className="form-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "invite-email-error" : undefined}
        />
        {error && (
          <span id="invite-email-error" className="form-error" role="alert">
            {error}
          </span>
        )}
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="invite-message">
          Message <span className="form-hint">(optional)</span>
        </label>
        <textarea
          id="invite-message"
          className="form-textarea"
          rows={2}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={invite.isPending}>
        <Send size={16} aria-hidden="true" /> {invite.isPending ? "Sending…" : "Send invitation"}
      </button>
    </form>
  );
}
