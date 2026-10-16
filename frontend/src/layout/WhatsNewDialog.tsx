import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Dialog } from "../components/Dialog";
import { APP_VERSION } from "../lib/config";
import { storage } from "../lib/storage";
import { LAST_SEEN_KEY, RELEASES } from "../lib/whatsNew";

/** Shown once per release to returning members (not on their very first visit). */
export function WhatsNewDialog() {
  const [open, setOpen] = useState(() => {
    const seen = storage.get(LAST_SEEN_KEY);
    if (!seen) {
      storage.set(LAST_SEEN_KEY, APP_VERSION);
      return false;
    }
    return seen !== APP_VERSION && RELEASES.some((r) => r.version === APP_VERSION);
  });
  const release = RELEASES.find((r) => r.version === APP_VERSION);
  const close = () => {
    storage.set(LAST_SEEN_KEY, APP_VERSION);
    setOpen(false);
  };
  if (!release) return null;
  return (
    <Dialog
      open={open}
      onClose={close}
      title={
        <span className="inline-icon">
          <Sparkles size={18} aria-hidden="true" /> What's new in Converge {release.version}
        </span>
      }
      footer={
        <button type="button" className="btn btn-primary" onClick={close}>
          Got it
        </button>
      }
    >
      <ul className="bullet-list">
        {release.highlights.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
    </Dialog>
  );
}
