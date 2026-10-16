import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Dialog } from "../components/Dialog";
import { APP_VERSION, REPO_URL } from "../lib/config";

/**
 * Opens a pre-filled GitHub issue. No token is needed and nothing is sent until the reporter
 * submits it on GitHub, where they can review it first.
 */
export function FeedbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation();
  const [kind, setKind] = useState<"bug" | "idea">("bug");
  const [text, setText] = useState("");

  const url = () => {
    const title = `${kind === "bug" ? "Bug" : "Idea"}: ${text.split("\n")[0].slice(0, 80) || "(describe it here)"}`;
    const body = `${text}\n\n---\nPage: \`${location.pathname}\`\nVersion: ${APP_VERSION}\nBrowser: ${navigator.userAgent}`;
    const params = new URLSearchParams({ title, body, labels: kind === "bug" ? "bug" : "enhancement" });
    return `${REPO_URL}/issues/new?${params.toString()}`;
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Send feedback"
      description="This opens a GitHub issue you can review before submitting. Please don't include personal data."
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <a
            className="btn btn-primary"
            href={url()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              setText("");
              onClose();
            }}
          >
            Continue on GitHub <ExternalLink size={14} aria-hidden="true" />
          </a>
        </>
      }
    >
      <fieldset className="segmented" aria-label="Feedback type">
        <label>
          <input type="radio" name="kind" checked={kind === "bug"} onChange={() => setKind("bug")} /> Something's broken
        </label>
        <label>
          <input type="radio" name="kind" checked={kind === "idea"} onChange={() => setKind("idea")} /> I have an idea
        </label>
      </fieldset>
      <label className="form-label" htmlFor="feedback-text">
        What happened, or what would help?
      </label>
      <textarea
        id="feedback-text"
        className="form-textarea"
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
    </Dialog>
  );
}
